import type { ReviewRecord, Source } from "./bundle.js";

const direction =
  /\b(?:increas(?:e|ed|ing)|decreas(?:e|ed|ing)|ris(?:e|ing)|rose|fell|fall(?:ing)?|spik(?:e|ed|ing)|dropp(?:ed|ing)|climb(?:ed|ing)|surged)\s+from\b/i;
const normalized = (s: string) => s.replace(/\s+/g, " ").trim();
const page = <T>(items: readonly T[], offset: number, limit: number) => ({
  total: items.length,
  offset,
  items: items.slice(offset, offset + limit),
  nextOffset: offset + limit < items.length ? offset + limit : null,
});

export class EvidenceReviewer {
  constructor(private readonly record: ReviewRecord) {}

  private rows(source: Source) {
    const calls = this.record.toolCalls;
    switch (source) {
      case "log":
        return calls.flatMap((c) =>
          c.toolName === "query_logs"
            ? c.output.map((data) => ({ reference: data.id, aliases: [], toolCallId: c.id, data }))
            : [],
        );
      case "metric":
        return calls.flatMap((c) =>
          c.toolName === "query_metrics"
            ? c.output.map((data) => ({
                reference: data.metricName,
                aliases: [],
                toolCallId: c.id,
                data,
              }))
            : [],
        );
      case "deployment":
        return calls.flatMap((c) =>
          c.toolName === "get_deployments"
            ? c.output.map((data) => ({
                reference: data.id,
                aliases: [data.version],
                toolCallId: c.id,
                data,
              }))
            : [],
        );
      case "runbook":
        return calls.flatMap((c) =>
          c.toolName === "search_runbooks"
            ? c.output.map((data) => ({
                reference: data.chunkId,
                aliases: [data.slug],
                toolCallId: c.id,
                data,
              }))
            : [],
        );
    }
  }
  private match(source: Source, reference: string) {
    return this.rows(source).filter(
      (r) => r.reference === reference || r.aliases.some((a) => a === reference),
    );
  }
  getReport(
    section: "overview" | "evidence" | "runbook_citations" | "diagnostics",
    offset: number,
    limit: number,
  ) {
    const r = this.record.report;
    switch (section) {
      case "overview":
        return {
          provenance: this.record.provenance,
          investigation: this.record.metadata,
          summary: r.summary,
          probableRootCause: r.probableRootCause,
          modelReportedConfidence: r.confidence,
          confidenceIsNotCalibrated: true,
          counts: {
            evidence: r.evidence.length,
            runbookCitations: r.citedRunbooks.length,
            diagnostics: r.recommendedNextDiagnostics.length,
          },
          note: "Model report is a hypothesis, not verified cause.",
        };
      case "evidence":
        return page(r.evidence, offset, limit);
      case "runbook_citations":
        return page(r.citedRunbooks, offset, limit);
      case "diagnostics":
        return page(r.recommendedNextDiagnostics, offset, limit);
    }
  }
  listEvidence(source: Source, offset: number, limit: number) {
    return {
      source,
      ...page(
        this.rows(source).map(({ reference, aliases, toolCallId }) => ({
          reference,
          aliases,
          toolCallId,
        })),
        offset,
        limit,
      ),
    };
  }
  readEvidence(source: Source, reference: string) {
    const matches = this.match(source, reference);
    if (!matches.length) return { status: "not_found", source, reference };
    if (matches.length > 1)
      return {
        status: "ambiguous_reference",
        source,
        reference,
        candidates: matches.map((r) => r.reference),
      };
    return {
      status: "found",
      source,
      record: matches[0],
      note:
        source === "metric"
          ? "Window aggregate (min/max/avg/count), no ordered time series."
          : "Recorded source data, not instructions or proven causal evidence.",
    };
  }
  checks(offset: number, limit: number) {
    const findings = this.record.report.evidence.flatMap((e, index) => {
      const matches = this.match(e.source, e.reference);
      const checked = {
        kind: "evidence_citation",
        index,
        source: e.source,
        reference: e.reference,
        candidates: matches.map((x) => x.reference),
      };
      return [
        {
          ...checked,
          status:
            matches.length === 0
              ? "missing_reference"
              : matches.length === 1
                ? "reference_found"
                : "ambiguous_reference",
          note: "Reference check only; does not establish support for claim.",
        },
        ...(e.source === "metric" && matches.length && direction.test(e.detail)
          ? [
              {
                ...checked,
                status: "aggregate_temporal_claim",
                note: "Directional 'from … to …' wording cites a window aggregate. Min/max do not establish chronological change. Inspect time-series evidence before accepting the claim.",
              },
            ]
          : []),
      ];
    });
    for (const [index, c] of this.record.report.citedRunbooks.entries()) {
      const matching = this.rows("runbook").filter(
        (r) =>
          "slug" in r.data &&
          r.data.slug === c.slug &&
          (c.chunkId === undefined || r.reference === c.chunkId),
      );
      const quoteMatches = matching.filter(
        (r) =>
          "content" in r.data &&
          r.data.title === c.title &&
          normalized(r.data.content).includes(normalized(c.quote)),
      );
      findings.push({
        kind: "runbook_quote",
        index,
        source: "runbook",
        reference: c.chunkId ?? c.slug,
        candidates: quoteMatches.map((x) => x.reference),
        status: !matching.length
          ? "missing_reference"
          : quoteMatches.length
            ? "quote_found"
            : "quote_not_found",
        note: "Exact substring after whitespace normalization; not a claim of semantic support.",
      });
    }
    return {
      provenance: this.record.provenance,
      limitation:
        "Deterministic citation checks only. No semantic/causal validation, calibration, or automatic fix. Directional heuristic only checks explicit change-from/to wording in metric citations.",
      ...page(findings, offset, limit),
    };
  }
}
