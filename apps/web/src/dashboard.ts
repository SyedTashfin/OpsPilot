export type DashboardConfig = {
  readonly apiBaseUrl: string;
  readonly langfuseBaseUrl: string;
};

export function resolveDashboardConfig(env: NodeJS.ProcessEnv = process.env): DashboardConfig {
  return {
    apiBaseUrl: env.WEB_PUBLIC_API_URL ?? "http://localhost:4000",
    langfuseBaseUrl: env.WEB_PUBLIC_LANGFUSE_URL ?? "http://localhost:3001",
  };
}

export function createDashboardHtml(config: DashboardConfig = resolveDashboardConfig()): string {
  const serialized = JSON.stringify(config).replace(/</g, "\\u003c");
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <title>OpsPilot — AI Investigation Dashboard</title>
    <link rel="stylesheet" href="/assets/styles.css" />
  </head>
  <body>
    <script>window.__OPSPILOT_CONFIG__ = ${serialized};</script>
    <header class="app-header">
      <div class="brand"><div class="brand-mark" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M2 12h4l3-7 5 14 3-7h5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div><strong>OpsPilot</strong><span class="brand-divider" aria-hidden="true"></span><span class="brand-context">Investigations</span></div>
      <span class="environment"><span class="status-dot"></span>Local demo · synthetic data</span>
    </header>
    <main class="main-panel">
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
            <button id="refreshButton" class="button ghost" type="button">Refresh</button>
            <button id="runInvestigationButton" class="button primary" type="button" disabled><span aria-hidden="true">▶</span> Run investigation</button>
          </div>
          <p id="actionNote" class="quiet">Four evidence queries, then one model call.</p>
          <div id="alertRegion" class="alert-region" role="status" aria-live="polite"></div>
        </div>
      </section>
      <section class="summary-strip" aria-label="Selected incident status">
        <div id="metricGrid" class="metric-grid"></div>
        <div class="system-health"><h2>System status</h2><div id="systemStatus" class="status-grid"></div></div>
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
          <div class="section-header"><div><h2>Investigation overview</h2><p>Review the latest loaded result or choose an incident to investigate.</p></div></div>
          <div id="overviewResult"></div>
        </section>
        <section id="investigation" class="section-panel" data-section="investigation" hidden>
          <div class="section-header"><div><h2>Investigation report</h2><p>Model-generated findings with citations; review before acting.</p></div><span id="investigationStatusBadge" class="badge muted">No investigation loaded</span></div>
          <div id="investigationDetail"></div>
        </section>
        <section id="incidents" class="section-panel" data-section="incidents">
          <div class="section-header"><div><h2>Incident list</h2><p>Choose an incident to view or investigate.</p></div><div class="filters" role="search"><input id="searchInput" type="search" placeholder="Search incidents" aria-label="Search incidents" /><select id="severityFilter" aria-label="Filter by severity"><option value="all">All severities</option><option value="sev1">SEV1</option><option value="sev2">SEV2</option><option value="sev3">SEV3</option><option value="sev4">SEV4</option></select></div></div>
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
      <footer class="workspace-footer">Local investigation demo. Synthetic telemetry only; no remediation is executed by this workflow.</footer>
    </main>
    <script type="module" src="/assets/app.js"></script>
  </body>
</html>`;
}
