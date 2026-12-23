#!/usr/bin/env node
/**
 * Build a self-contained replay page from a recorded OpsPilot investigation.
 *
 * Usage:
 *   node scripts/demo/build-replay.mjs <investigation.json> <output.html>
 *
 * The page embeds real persisted output and performs no inference: it only
 * reveals what the application already produced during a recorded run.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

// Recorded rows carry nested objects (log attributes, deployment metadata).
// String() turns those into "[object Object]" in the published replay, which
// reads as a rendering bug to anyone reviewing the recorded output.
const fmtValue = (value) => {
  if (value === null || value === undefined) return "";
  // Recorded metrics arrive as 0.07416666666666667; three decimals is the
  // precision the report itself carries.
  if (typeof value === "number") {
    return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(3)));
  }
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
};

const [, , inputPath, outputPath] = process.argv;
if (!inputPath || !outputPath) {
  console.error("usage: build-replay.mjs <investigation.json> <output.html>");
  process.exit(1);
}

const raw = JSON.parse(readFileSync(inputPath, "utf8"));

const promptStep = raw.steps?.find((step) => step.stepType === "prompt");
const finalStep = raw.steps?.find((step) => step.stepType === "final");
const promptChars = promptStep?.content?.length ?? 0;

const toStep = (toolCall, index) => ({
  kind: "tool",
  order: index + 1,
  name: toolCall.toolName,
  latencyMs: toolCall.latencyMs ?? null,
  status: toolCall.status ?? "success",
  rows: (toolCall.output ?? []).map((row) => {
    if (row && typeof row === "object") {
      const entries = Object.entries(row).filter(
        ([key]) => !["id", "incidentId", "createdAt"].includes(key),
      );
      return Object.fromEntries(
        entries.slice(0, 4).map(([k, v]) => [k, fmtValue(v).slice(0, 160)]),
      );
    }
    return { value: fmtValue(row).slice(0, 160) };
  }),
});

const tools = (raw.toolCalls ?? []).map(toStep);

const dataset = {
  recordedFrom: "local OpsPilot run",
  provider: raw.provider,
  model: raw.model,
  promptVersion: raw.promptVersion,
  incident: {
    title: raw.incidentTitle,
    service: raw.serviceName,
    status: raw.status,
  },
  timing: {
    startedAt: raw.startedAt,
    completedAt: raw.completedAt,
    latencyMs: raw.latencyMs,
    promptChars,
  },
  tools,
  report: {
    summary: raw.summary,
    probableRootCause: raw.probableRootCause,
    confidence: raw.confidence,
    evidence: (raw.evidence ?? []).map((item) => ({
      source: item.source,
      reference: item.reference ?? item.id ?? "",
      detail: item.detail ?? "",
    })),
    runbooks: (raw.citedRunbooks ?? []).map((runbook) => ({
      title: runbook.title,
      quote: runbook.quote ?? "",
    })),
    nextDiagnostics: raw.recommendedNextDiagnostics ?? [],
    validatedJson: finalStep?.content ? JSON.parse(finalStep.content) : null,
  },
};

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>OpsPilot — recorded investigation replay</title>
<style>
  :root {
    color-scheme: dark;
    --bg: #0a0b0d;
    --panel: #101216;
    --panel-2: #15181d;
    --border: #23262d;
    --border-soft: #1b1e24;
    --text: #e7e9ee;
    --muted: #8b919c;
    --accent: #5b8cff;
    --green: #34d399;
    --amber: #fbbf24;
    --mono: ui-monospace, SFMono-Regular, Menlo, monospace;
    --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0; background: var(--bg); color: var(--text);
    font-family: var(--sans); font-size: 14px; line-height: 1.55;
  }
  .wrap { max-width: 1180px; margin: 0 auto; padding: 28px 22px 56px; }
  .banner {
    display: flex; gap: 10px; align-items: baseline; flex-wrap: wrap;
    border: 1px solid var(--border); border-radius: 10px;
    background: var(--panel); padding: 12px 14px; margin-bottom: 22px;
    color: var(--muted); font-size: 13px;
  }
  .banner strong { color: var(--text); font-weight: 600; }
  header.top { margin-bottom: 18px; }
  .eyebrow {
    margin: 0 0 6px; font: 600 11px/1.2 var(--mono);
    letter-spacing: .1em; text-transform: uppercase; color: var(--muted);
  }
  h1 { margin: 0; font-size: 26px; font-weight: 600; letter-spacing: -0.02em; }
  .meta { margin: 8px 0 0; color: var(--muted); font-size: 13px; }
  .meta code { font-family: var(--mono); color: #b9c0cc; }
  .controls { display: flex; gap: 8px; flex-wrap: wrap; margin: 18px 0 22px; }
  button {
    font: inherit; font-size: 13px; cursor: pointer;
    border: 1px solid var(--border); border-radius: 8px;
    background: var(--panel-2); color: var(--text); padding: 8px 13px;
  }
  button:hover { border-color: #333844; }
  button.primary { background: #1d2a4d; border-color: #2b3c6b; }
  button:disabled { opacity: .45; cursor: default; }
  .grid { display: grid; grid-template-columns: minmax(0, 300px) minmax(0, 1fr); gap: 18px; }
  @media (max-width: 820px) { .grid { grid-template-columns: 1fr; } }
  .card { border: 1px solid var(--border); border-radius: 12px; background: var(--panel); }
  .card h2 {
    margin: 0; padding: 13px 15px; font-size: 12px; font-weight: 600;
    letter-spacing: .08em; text-transform: uppercase; color: var(--muted);
    border-bottom: 1px solid var(--border-soft); font-family: var(--mono);
  }
  .steps { list-style: none; margin: 0; padding: 8px; }
  .steps li {
    display: flex; gap: 10px; align-items: flex-start;
    padding: 9px 9px; border-radius: 8px; border: 1px solid transparent;
    color: var(--muted); font-size: 13px;
  }
  .steps li.active { border-color: var(--border); background: var(--panel-2); color: var(--text); }
  .steps li.done { color: #a7aeba; }
  .dot {
    width: 18px; height: 18px; flex: none; border-radius: 50%;
    border: 1px solid var(--border); display: grid; place-items: center;
    font: 600 10px/1 var(--mono); color: var(--muted); margin-top: 1px;
  }
  .steps li.done .dot { border-color: #2c4a3c; background: #12241c; color: var(--green); }
  .steps li.active .dot { border-color: #35507f; background: #16233c; color: #9db8ff; }
  .step-name { font-family: var(--mono); font-size: 12.5px; }
  .step-sub { display: block; font-size: 11.5px; color: #6f7683; }
  .detail { padding: 16px; min-height: 320px; }
  .detail h3 { margin: 0 0 4px; font-size: 17px; font-weight: 600; letter-spacing: -0.01em; }
  .detail .sub { margin: 0 0 14px; color: var(--muted); font-size: 12.5px; font-family: var(--mono); }
  .rows { display: grid; gap: 8px; }
  .row {
    border: 1px solid var(--border-soft); border-radius: 8px;
    background: var(--panel-2); padding: 9px 11px;
    font-family: var(--mono); font-size: 12px; color: #b7bec9;
    overflow-wrap: anywhere;
  }
  .row .k { color: #6f7683; }
  .row .v { color: #d7dce5; }
  .kv { display: flex; gap: 8px; flex-wrap: wrap; }
  .tag {
    display: inline-block; font: 600 10.5px/1.6 var(--mono); text-transform: uppercase;
    letter-spacing: .06em; padding: 1px 7px; border-radius: 5px;
    border: 1px solid var(--border); color: var(--muted);
  }
  .tag.ok { color: var(--green); border-color: #2c4a3c; background: #101f19; }
  .tag.warn { color: var(--amber); border-color: #4a3d1c; background: #211d11; }
  .report-block { margin-top: 14px; }
  .report-block h4 {
    margin: 0 0 6px; font: 600 11px/1.2 var(--mono); letter-spacing: .09em;
    text-transform: uppercase; color: var(--muted);
  }
  .report-block p { margin: 0 0 4px; }
  ul.plain { margin: 0; padding-left: 18px; }
  ul.plain li { margin: 0 0 5px; }
  .confidence { display: flex; align-items: center; gap: 10px; }
  .bar { height: 6px; width: 140px; border-radius: 3px; background: #1e222a; overflow: hidden; }
  .bar span { display: block; height: 100%; background: var(--green); }
  .empty { color: var(--muted); font-size: 13px; }
  footer { margin-top: 24px; color: #6f7683; font-size: 12px; }
  footer code { font-family: var(--mono); color: #8b919c; }
</style>
</head>
<body>
<div class="wrap">
  <div class="banner">
    <strong>Recorded replay.</strong>
    <span>Real output persisted by one local OpsPilot run. Telemetry is synthetic. This page performs no inference and calls no model.</span>
  </div>

  <header class="top">
    <p class="eyebrow">OpsPilot · incident investigation</p>
    <h1 id="incidentTitle"></h1>
    <p class="meta" id="incidentMeta"></p>
  </header>

  <div class="controls">
    <button id="play" class="primary">Play replay</button>
    <button id="step">Next step</button>
    <button id="reset">Reset</button>
  </div>

  <div class="grid">
    <section class="card">
      <h2>Workflow</h2>
      <ul class="steps" id="steps"></ul>
    </section>
    <section class="card">
      <h2>Recorded output</h2>
      <div class="detail" id="detail"><p class="empty">Press “Play replay” or step through the workflow.</p></div>
    </section>
  </div>

  <footer>
    Source: one completed investigation recorded from the OpsPilot demo run
    (<code id="footModel"></code>). Prompt version <code id="footPrompt"></code>.
  </footer>
</div>

<script type="application/json" id="dataset">${JSON.stringify(dataset).replace(/</g, "\\u003c")}</script>
<script>
(function () {
  var data = JSON.parse(document.getElementById("dataset").textContent);
  var labels = [];
  data.tools.forEach(function (tool) { labels.push({ kind: "tool", name: tool.name, latency: tool.latencyMs, data: tool }); });
  labels.push({ kind: "llm", name: "LLM call", latency: data.timing.latencyMs, data: null });
  labels.push({ kind: "report", name: "Final report", latency: null, data: null });

  var index = -1;
  var timer = null;
  var elSteps = document.getElementById("steps");
  var elDetail = document.getElementById("detail");

  function fmtMs(ms) {
    if (ms == null) return "";
    return ms >= 1000 ? (ms / 1000).toFixed(1) + " s" : ms + " ms";
  }
  function esc(text) {
    return String(text).replace(/[&<>"]/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch];
    });
  }

  document.getElementById("incidentTitle").textContent = data.incident.title;
  document.getElementById("incidentMeta").innerHTML =
    esc(data.incident.service) + " · synthetic local dataset · " +
    esc(data.provider) + " / " + esc(data.model) + " · recorded " +
    esc(new Date(data.timing.completedAt).toLocaleString("en-GB")) +
    " · total " + esc(fmtMs(data.timing.latencyMs));
  document.getElementById("footModel").textContent = data.provider + " / " + data.model;
  document.getElementById("footPrompt").textContent = data.promptVersion;

  function renderSteps() {
    elSteps.innerHTML = labels.map(function (item, i) {
      var cls = i === index ? "active" : i < index ? "done" : "";
      return '<li class="' + cls + '"><span class="dot">' + (i < index ? "✓" : i + 1) + "</span>" +
        '<span><span class="step-name">' + esc(item.name) + "</span>" +
        '<span class="step-sub">' + (item.latency != null ? esc(fmtMs(item.latency)) : "application-owned") + "</span></span></li>";
    }).join("");
  }

  function renderDetail() {
    if (index < 0) {
      elDetail.innerHTML = '<p class="empty">Press “Play replay” or step through the workflow.</p>';
      return;
    }
    var item = labels[index];
    if (item.kind === "tool") {
      var rows = item.data.rows.map(function (row) {
        return '<div class="row">' + Object.keys(row).map(function (k) {
          return '<span class="k">' + esc(k) + '</span> <span class="v">' + esc(row[k]) + "</span>";
        }).join(" · ") + "</div>";
      }).join("");
      elDetail.innerHTML =
        "<h3>" + esc(item.name) + "</h3>" +
        '<p class="sub">application-owned query · ' + esc(fmtMs(item.latency)) +
        " · " + item.data.rows.length + " record" + (item.data.rows.length === 1 ? "" : "s") + " returned</p>" +
        '<div class="rows">' + (rows || '<p class="empty">No records.</p>') + "</div>";
      return;
    }
    if (item.kind === "llm") {
      elDetail.innerHTML =
        "<h3>One bounded model call</h3>" +
        '<p class="sub">' + esc(data.provider) + " / " + esc(data.model) +
        " · " + esc(fmtMs(data.timing.latencyMs)) + " · prompt " + esc(data.promptVersion) + "</p>" +
        '<div class="rows"><div class="row"><span class="k">prompt assembled from</span> <span class="v">' +
        data.tools.length + " evidence queries · " + data.timing.promptChars + " characters</span></div>" +
        '<div class="row"><span class="k">model output</span> <span class="v">validated against the report schema before persistence</span></div></div>' +
        '<div class="report-block"><h4>Why this matters</h4><p>The application decided what evidence to collect and owned the failure handling. The model only turned that evidence into the structured report below.</p></div>';
      return;
    }
    var evidence = data.report.evidence.map(function (item2) {
      return '<li><span class="tag">' + esc(item2.source) + "</span> " + esc(item2.detail || item2.reference) + "</li>";
    }).join("");
    var runbooks = data.report.runbooks.map(function (rb) {
      return '<li><strong>' + esc(rb.title) + '</strong><br><span class="k">' + esc(rb.quote) + '</span></li>';
    }).join("");
    var next = data.report.nextDiagnostics.map(function (line) { return "<li>" + esc(line) + "</li>"; }).join("");
    elDetail.innerHTML =
      "<h3>" + esc(data.report.probableRootCause) + "</h3>" +
      '<p class="sub"><span class="tag ok">completed</span> confidence ' + Math.round(data.report.confidence * 100) + "%</p>" +
      '<div class="confidence"><div class="bar"><span style="width:' + Math.round(data.report.confidence * 100) + '%"></span></div></div>' +
      '<div class="report-block"><h4>Summary</h4><p>' + esc(data.report.summary) + "</p></div>" +
      '<div class="report-block"><h4>Evidence cited</h4><ul class="plain">' + evidence + "</ul></div>" +
      '<div class="report-block"><h4>Runbook retrieved (pgvector)</h4><ul class="plain">' + runbooks + "</ul></div>" +
      '<div class="report-block"><h4>Recommended next diagnostics</h4><ul class="plain">' + next + "</ul></div>";
  }

  function advance() {
    if (index >= labels.length - 1) { stop(); return; }
    index += 1;
    renderSteps(); renderDetail();
    if (index === labels.length - 1) stop();
  }
  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
    document.getElementById("play").textContent = "Play replay";
  }
  document.getElementById("play").addEventListener("click", function () {
    if (timer) { stop(); return; }
    if (index >= labels.length - 1) { index = -1; }
    this.textContent = "Pause";
    advance();
    timer = setInterval(advance, 2200);
  });
  document.getElementById("step").addEventListener("click", function () { stop(); advance(); });
  document.getElementById("reset").addEventListener("click", function () { stop(); index = -1; renderSteps(); renderDetail(); });

  renderSteps();
})();
</script>
</body>
</html>
`;

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, html, "utf8");
console.log(`wrote ${outputPath} (${html.length} bytes)`);
