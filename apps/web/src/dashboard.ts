import { createHash } from "node:crypto";

export type DashboardConfig = {
  readonly apiBaseUrl: string;
  readonly langfuseBaseUrl: string;
};

export type RecordedDashboardConfig = {
  readonly mode: "recorded";
};

export function resolveDashboardConfig(env: NodeJS.ProcessEnv = process.env): DashboardConfig {
  return {
    apiBaseUrl: env.WEB_PUBLIC_API_URL ?? "http://localhost:4000",
    langfuseBaseUrl: env.WEB_PUBLIC_LANGFUSE_URL ?? "http://localhost:3001",
  };
}

export function createDashboardHtml(
  config: DashboardConfig | RecordedDashboardConfig = resolveDashboardConfig(),
): string {
  const serialized = JSON.stringify(config).replace(/</g, "\\u003c");
  const recorded = "mode" in config && config.mode === "recorded";
  const script = `window.__OPSPILOT_CONFIG__ = ${serialized};`;
  const scriptHash = createHash("sha256").update(script).digest("base64");
  const assetPrefix = recorded ? "./assets/" : "/assets/";
  const csp = recorded
    ? `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' 'sha256-${scriptHash}'; style-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'" />`
    : "";
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <title>OpsPilot — AI Investigation Dashboard</title>
    ${csp}
    <link rel="stylesheet" href="${assetPrefix}styles.css" />
  </head>
  <body${recorded ? ' data-mode="recorded"' : ""}>
    <script>${script}</script>
    <header class="app-header">
      <div class="brand"><div class="brand-mark" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M2 12h4l3-7 5 14 3-7h5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div><strong>OpsPilot</strong><span class="brand-divider" aria-hidden="true"></span><span class="brand-context">Investigations</span></div>
      <span class="environment"><span class="status-dot"></span>${recorded ? "Recorded demo · synthetic data" : "Local demo · synthetic data"}</span>
    </header>
    <main class="main-panel">
      ${recorded ? `<aside class="recorded-notice" aria-label="Recorded demonstration"><div><strong>Explore a real recorded investigation</strong><p>Saved on 23 December 2026 from a local Ollama run on synthetic telemetry. This interactive demo is read-only; it does not call an AI model or a live backend.</p></div><a href="./investigation.json" download>Download the recorded data ↓</a></aside>` : ""}
      <div class="breadcrumb">Incident workspace <span aria-hidden="true">/</span> <span id="incidentBreadcrumb">No incident selected</span></div>
      <section class="incident-context" aria-labelledby="incidentService">
        <div class="incident-copy">
          <div class="incident-meta" id="incidentMeta"></div>
          <h1 id="incidentService">Loading incidents…</h1>
          <h2 id="overview-title"></h2>
          <p id="heroReason"></p>
        </div>
        <div class="incident-actions">
          <div class="topbar-actions">
            <button id="refreshButton" class="button ghost" type="button">${recorded ? "Reload record" : "Refresh"}</button>
            ${recorded ? '<a class="button primary" id="localRunLink" href="https://github.com/SyedTashfin/OpsPilot#quick-start" target="_blank" rel="noopener noreferrer">Run locally ↗</a>' : '<button id="runInvestigationButton" class="button primary" type="button" disabled><span aria-hidden="true">▶</span> Run investigation</button>'}
          </div>
          <p id="actionNote" class="quiet">${recorded ? "New investigations run only in a local installation." : "Four evidence queries, then one model call."}</p>
          <div id="alertRegion" class="alert-region" role="status" aria-live="polite"></div>
        </div>
      </section>
      <section class="summary-strip" aria-label="Selected incident status">
        <div id="metricGrid" class="metric-grid"></div>
        <div class="system-health"><h2>${recorded ? "Demo status" : "System status"}</h2><div id="systemStatus" class="status-grid"></div></div>
      </section>
      <nav class="workspace-nav" aria-label="Incident workspace">
        <a href="#overview" data-route="overview" aria-current="page">Overview</a>
        <a href="#incidents" data-route="incidents">Incidents</a>
        <a href="#investigation" data-route="investigation">Investigation</a>
        <a href="#timeline" data-route="timeline">Timeline</a>
        <a href="#evidence" data-route="evidence">Evidence</a>
        <a href="#langfuse" data-route="langfuse">Trace</a>
      </nav>
      <div class="workspace">
        <section id="overview" class="section-panel" data-section="overview">
          <div class="section-header"><div><h2>Investigation overview</h2><p>${recorded ? "Explore the saved report and its source data." : "Review the latest loaded result or choose an incident to investigate."}</p></div></div>
          <div id="overviewResult"></div>
        </section>
        <section id="investigation" class="section-panel" data-section="investigation" hidden>
          <div class="section-header"><div><h2>Investigation report</h2><p>Model-generated findings with citations; review before acting.</p></div><span id="investigationStatusBadge" class="badge muted">No investigation loaded</span></div>
          <div id="investigationDetail"></div>
        </section>
        <section id="incidents" class="section-panel" data-section="incidents">
          <div class="section-header"><div><h2>Incident list</h2><p>${recorded ? "Filter or select the recorded synthetic incident." : "Choose an incident to view or investigate."}</p></div><div class="filters" role="search"><input id="searchInput" type="search" placeholder="Search incidents" aria-label="Search incidents" /><select id="severityFilter" aria-label="Filter by severity"><option value="all">All severities</option><option value="sev1">SEV1</option><option value="sev2">SEV2</option><option value="sev3">SEV3</option><option value="sev4">SEV4</option></select></div></div>
          <div class="table-wrap" role="region" tabindex="0" aria-label="Detected incidents table"><table class="incident-table"><thead><tr><th scope="col">Service / incident</th><th scope="col">Severity</th><th scope="col">Status</th><th scope="col">Detected</th><th scope="col">Loaded result</th><th scope="col">Model estimate</th></tr></thead><tbody id="incidentRows"></tbody></table></div>
        </section>
        <section id="timeline" class="section-panel" data-section="timeline" hidden>
          <div class="section-header"><div><h2>Tool timeline</h2><p>Recorded execution order; tool durations are distinct from total workflow time.</p></div></div>
          <div id="timelineList" class="timeline-list"></div>
        </section>
        <section id="evidence" class="section-panel" data-section="evidence" hidden>
          <div class="section-header"><div><h2>Evidence panel</h2><p>Inspect report citations, runbook excerpts, and the original tool output.</p></div></div>
          <div id="evidencePanel" class="evidence-list"></div>
        </section>
        <section id="langfuse" class="section-panel" data-section="langfuse" hidden>
          <div class="section-header"><div><h2>Langfuse integration</h2><p>Optional link to the investigation's recorded trace.</p></div></div>
          <div id="langfusePanel"></div>
        </section>
      </div>
      <footer class="workspace-footer">${recorded ? "Read-only demonstration of a real recorded local run on synthetic telemetry. No live inference, backend access, or remediation." : "Local investigation demo. Synthetic telemetry only; no remediation is executed by this workflow."}</footer>
    </main>
    <script type="module" src="${assetPrefix}app.js"></script>
  </body>
</html>`;
}
