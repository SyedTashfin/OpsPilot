import { createHash } from "node:crypto";
import { constants, openSync, fstatSync, readSync, closeSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { z } from "zod";

export const MAX_FILE_BYTES = 1024 * 1024;
export const PINNED_SHA = "8eed76c9cf6f33aafe3083cae2dc471a8287f4f7c6cb50602f5b7bc3ab4a142d";
export const DEFAULT_BUNDLE = fileURLToPath(
  new URL("../../../docs/assets/demo/opspilot-recorded-run-2026-12-23.json", import.meta.url),
);
export const Source = z.enum(["log", "metric", "deployment", "runbook"]);
export type Source = z.infer<typeof Source>;
const id = z
  .string()
  .min(1)
  .max(128)
  .refine((v) => v.trim().length > 0, "Blank reference");
const text = z
  .string()
  .min(1)
  .max(4096)
  .refine((v) => v.trim().length > 0, "Blank text");
const date = z.iso.datetime({ offset: true });
const number = z.number().finite();
const log = z.object({
  id,
  timestamp: date,
  level: id,
  message: text,
  attributes: z.object({
    latencyMs: number.optional(),
    retryCount: number.optional(),
    retry_count: number.optional(),
    feature_store_timeout_ms: number.optional(),
    statusCode: number.optional(),
    endpoint: id.optional(),
  }),
});
const metric = z
  .object({
    metricName: id,
    unit: id,
    min: number,
    max: number,
    avg: number,
    samples: z.number().int().positive(),
  })
  .refine((m) => m.min <= m.avg && m.avg <= m.max, "Invalid metric bounds");
const deployment = z.object({
  id,
  version: id,
  commitSha: id,
  status: id,
  deployedAt: date,
  metadata: z.object({ change: text.optional(), risk: id.optional() }),
});
const runbook = z.object({ chunkId: id, slug: id, title: text, content: text, score: number });
const evidence = z.object({ source: Source, reference: id, detail: text });
const citation = z.object({ title: text, slug: id, chunkId: id.optional(), quote: text });
const report = z.object({
  summary: text,
  probableRootCause: text,
  confidence: number.min(0).max(1),
  evidence: z.array(evidence).min(1).max(64),
  citedRunbooks: z.array(citation).max(64),
  recommendedNextDiagnostics: z.array(text).max(16),
});
const calls = z
  .array(
    z.discriminatedUnion("toolName", [
      z.object({
        id,
        toolName: z.literal("query_logs"),
        status: z.literal("success"),
        output: z.array(log).max(80),
      }),
      z.object({
        id,
        toolName: z.literal("query_metrics"),
        status: z.literal("success"),
        output: z.array(metric).max(80),
      }),
      z.object({
        id,
        toolName: z.literal("get_deployments"),
        status: z.literal("success"),
        output: z.array(deployment).max(5),
      }),
      z.object({
        id,
        toolName: z.literal("search_runbooks"),
        status: z.literal("success"),
        output: z.array(runbook).max(16),
      }),
    ]),
  )
  .length(4)
  .refine(
    (x) =>
      x.length === 4 &&
      new Set(x.map((t) => t.toolName)).size === 4 &&
      new Set(x.map((t) => t.id)).size === 4,
    "Expected one successful call per evidence source",
  );
const metadata = z.object({
  id,
  incidentId: id,
  incidentTitle: text,
  serviceName: id,
  status: z.literal("completed"),
  provider: id,
  model: id,
  promptVersion: id,
  startedAt: date,
  completedAt: date,
});
const recorded = z.object({
  schemaVersion: z.literal(1),
  provenance: z.object({ recordedDateUtc: z.iso.date() }),
  incident: z.object({ id, serviceName: id, title: text }),
  investigation: metadata,
  toolCalls: calls,
  report: report.extend({
    investigationId: id,
    incidentId: id,
    serviceName: id,
    status: z.literal("completed"),
  }),
});
const detail = metadata.extend({ ...report.shape, toolCalls: calls });
export type Evidence = z.infer<typeof evidence>;
export type Report = z.infer<typeof report>;
export type ReviewRecord = {
  metadata: z.infer<typeof metadata>;
  report: Report;
  toolCalls: z.infer<typeof calls>;
  provenance: { sha256: string; source: "pinned-synthetic-record" | "user-supplied-unverified" };
};

function readBounded(path: string): Buffer {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const st = fstatSync(fd);
    if (!st.isFile() || st.size > MAX_FILE_BYTES || st.size === 0)
      throw new Error("Bundle must be a nonempty regular file of at most 1 MiB.");
    const buffer = Buffer.alloc(MAX_FILE_BYTES + 1);
    let size = 0;
    while (size < buffer.length) {
      const n = readSync(fd, buffer, size, buffer.length - size, null);
      if (!n) break;
      size += n;
    }
    if (!size || size > MAX_FILE_BYTES) throw new Error("Bundle exceeds 1 MiB or is empty.");
    return buffer.subarray(0, size);
  } finally {
    closeSync(fd);
  }
}

export function loadBundle(
  path = DEFAULT_BUNDLE,
  requirePinned = path === DEFAULT_BUNDLE,
): ReviewRecord {
  const bytes = readBounded(path);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  if (requirePinned && sha256 !== PINNED_SHA) throw new Error("Pinned bundle SHA-256 mismatch.");
  let input: unknown;
  try {
    input = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new Error("Bundle is not valid UTF-8 JSON.");
  }
  const p = recorded.safeParse(input);
  let record: Omit<ReviewRecord, "provenance">;
  if (p.success) {
    const d = p.data;
    if (
      d.investigation.incidentId !== d.incident.id ||
      d.report.incidentId !== d.incident.id ||
      d.report.investigationId !== d.investigation.id ||
      d.incident.serviceName !== d.investigation.serviceName ||
      d.report.serviceName !== d.investigation.serviceName
    )
      throw new Error("Bundle identity mismatch.");
    record = { metadata: d.investigation, report: report.parse(d.report), toolCalls: d.toolCalls };
  } else {
    // Existing GET /api/investigations/:id detail payload. Ignore steps (raw prompt) and unknown fields.
    if (typeof input === "object" && input !== null && "schemaVersion" in input)
      throw new Error("Unsupported or invalid recorded bundle schema.");
    const d = detail.safeParse(input);
    if (!d.success) throw new Error("Invalid completed OpsPilot investigation detail.");
    record = {
      metadata: metadata.parse(d.data),
      report: report.parse(d.data),
      toolCalls: d.data.toolCalls,
    };
  }
  for (const call of record.toolCalls) {
    const refs =
      call.toolName === "query_logs" || call.toolName === "get_deployments"
        ? call.output.map((x) => x.id)
        : call.toolName === "query_metrics"
          ? call.output.map((x) => x.metricName)
          : call.output.map((x) => x.chunkId);
    if (new Set(refs).size !== refs.length)
      throw new Error("Duplicate evidence references in bundle.");
  }
  return {
    ...record,
    provenance: {
      sha256,
      source: sha256 === PINNED_SHA ? "pinned-synthetic-record" : "user-supplied-unverified",
    },
  };
}
