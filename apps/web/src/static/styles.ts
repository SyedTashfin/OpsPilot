export const dashboardStyles = String.raw`
@font-face { font-family: "Barlow Condensed"; src: url("./fonts/barlow-condensed-500.woff2") format("woff2"); font-weight:500; font-display:swap; }
@font-face { font-family: "Barlow Condensed"; src: url("./fonts/barlow-condensed-600.woff2") format("woff2"); font-weight:600; font-display:swap; }
@font-face { font-family: "Barlow Condensed"; src: url("./fonts/barlow-condensed-700.woff2") format("woff2"); font-weight:700; font-display:swap; }
@font-face { font-family: "Instrument Sans"; src: url("./fonts/instrument-sans-400.woff2") format("woff2"); font-weight:400 600; font-display:swap; }
:root {
  color-scheme: light;
  --page:#fff; --surface:#fff; --subtle:#fff; --line:#e4e5e6; --line-soft:#e4e5e6;
  --text:#16181a; --muted:#5f6367; --accent:#16181a; --marker:#f2c14e; --accent-light:#fff;
  --green:#16181a; --amber:#16181a; --red:#16181a;
  --mono:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;
  --sans:"Instrument Sans",Arial,sans-serif;
  --display:"Barlow Condensed","Arial Narrow",Arial,sans-serif;
}
* { box-sizing: border-box; }
[hidden] { display: none !important; }
body { margin: 0; min-width: 0; font: 15px/1.58 var(--sans); color: var(--text); background: var(--page); -webkit-font-smoothing: antialiased; }
button, input, select { font: inherit; }
button, a, summary { -webkit-tap-highlight-color: transparent; }
button { cursor: pointer; }
a { color: var(--accent); }
:focus-visible { outline: 2px solid var(--text); outline-offset: 3px; }
button:disabled { opacity: .58; cursor: not-allowed; }
.app-header { height:64px; padding:0 max(24px, calc((100vw - 1112px) / 2)); display:flex; justify-content:space-between; align-items:center; gap:16px; border-bottom:1px solid var(--line); }
.brand { display:flex; align-items:center; gap: 11px; min-width:0; color: var(--text); }
.brand strong { font:700 27px/1 var(--display); letter-spacing:-.02em; }

.brand-divider { color:var(--muted); font-size:12px; margin:0 2px; }
.brand-context { color:var(--muted); font-size:11px; text-transform:uppercase; letter-spacing:.12em; font-weight:600; }
.environment { display:flex; align-items:center; gap:8px; color:var(--muted); font-size:12px; text-align:right; }
.status-dot { display:inline-block; flex:0 0 auto; width:6px; height:6px; background:var(--text); }
.status-dot.success { background:var(--text); }
.status-dot.warn { background:transparent; border:1px solid var(--text); }
.status-dot.error { background:transparent; border:1px solid var(--text); transform:rotate(45deg); }
.main-panel { max-width:1200px; padding:28px 44px 24px; margin:auto; min-width:0; }
.recorded-notice { display:flex; align-items:center; justify-content:space-between; gap:18px; padding:0 0 16px; margin:0 0 24px; border-bottom:1px solid var(--line); }
.recorded-notice strong { font-size:13px;font-weight:600; }
.recorded-notice p { margin:3px 0 0; color:var(--muted); font-size:12px; max-width:68ch; }
.recorded-notice a { flex:none; font-size:13px; font-weight:600; text-underline-offset:4px; }
.review-note { border-top:1px solid var(--line); padding:14px 0 0; margin:22px 0 0; color:var(--muted); font-size:13px; }
.review-note p { margin:4px 0 0; overflow-wrap:anywhere; }
.evidence-list > .review-note { margin:0 0 18px; }
.diagnostic-disclaimer { margin-top:9px !important; }
.breadcrumb { font-size:12px; color:var(--muted); margin:0 0 17px; }
.breadcrumb span:not(:last-child) { margin:0 7px; color:#8b969e; }
.breadcrumb span:last-child { color:var(--text); overflow-wrap:anywhere; }
.incident-context { display:grid; grid-template-columns:minmax(0,1.3fr) minmax(0,.7fr); align-items:start; gap:58px; padding-bottom:28px; }
.incident-meta { display:flex; flex-wrap:wrap; gap:10px 14px; align-items:center; font-size:12px; color:var(--muted); margin-bottom:13px; }
.incident-context h1 { font:700 clamp(46px,6vw,76px)/.95 var(--display); letter-spacing:-.025em; margin:0 0 13px; overflow-wrap:anywhere; }
.incident-context h2 { font:600 24px/1.12 var(--display); margin:12px 0 9px; overflow-wrap:anywhere; }
.incident-context p { margin:0; color:var(--muted); max-width:68ch; overflow-wrap:anywhere; }
.incident-actions { padding-top:18px; text-align:left; min-width:0; }
.topbar-actions { display:flex; justify-content:flex-start; align-items:center; gap:16px; flex-wrap:wrap; }
.button { font-size:13px; font-weight:600; border:1px solid var(--text); padding:10px 15px; min-height:44px; color:var(--text); background:var(--surface); transition:background .15s, border-color .15s; white-space:nowrap; border-radius:0; }
.button.primary { background:var(--text); border-color:var(--text); color:#fff; }
.button.primary span { margin-right:4px; font-size:11px; }
.button.primary:hover:not(:disabled) { background:#3c3f42; }
.button.ghost:hover:not(:disabled) { text-decoration:underline; }
a.button { text-decoration:none; display:inline-flex; align-items:center; }
.incident-actions .quiet { margin:9px 0 0; font-size:12px; }
.alert-region { text-align:left; }
.alert { margin-top:10px; padding:9px 0; border-top:1px solid var(--text); color:var(--text); font-size:13px; }
.alert.error { font-weight:600; }
.badge { display:inline-flex; align-items:center; gap:5px; color:var(--muted); font-size:12px; font-weight:600; line-height:1.2; text-transform:none; white-space:nowrap; }
.badge::before { content:"·"; font-size:16px; color:currentColor; flex:none; }
.badge.success { color:var(--text); }
.badge.error { color:var(--text); text-decoration:underline; }
.badge.warn { color:var(--text); }
.badge.severity { font-weight:600; letter-spacing:.01em; }
.badge.severity::before { display:none; }
.badge.muted { color:var(--muted); }
.summary-strip { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,300px); border-block:1px solid var(--line); margin-bottom:17px; min-width:0; }
.metric-grid { display:flex; flex-wrap:wrap; gap:12px 24px; align-content:center; min-width:0; padding:12px 0; }
.metric-block { min-width:0; padding:0; border:0; }
.metric-block:last-child { border-right:0; }
.metric-label { color:var(--muted); font-size:11px; font-weight:600; display:block; letter-spacing:.08em; text-transform:uppercase; }
.metric-value { margin-top:2px; color:var(--text); font:600 25px/1.1 var(--display); overflow-wrap:anywhere; font-variant-numeric:tabular-nums; }
.metric-footnote { color:var(--muted); font-size:12px; line-height:1.4; margin-top:4px; overflow-wrap:anywhere; }
.system-health { min-width:0; padding:12px 0 12px 18px; border-left:1px solid var(--line); }
.system-health h2 { margin:0 0 7px; font-size:12px;color:var(--muted);font-weight:600; }
.status-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px 12px; }
.status-item { display:flex; flex-wrap:wrap; align-items:center; gap:5px; min-width:0; font-size:11px; color:var(--muted); }
.status-item strong { font-size:11px; color:var(--text); font-weight:550; overflow-wrap:anywhere; }
.status-item.wide { grid-column:1/-1; }
.workspace-nav { width:100%; min-width:0; display:flex; gap:27px; border-bottom:1px solid var(--line); overflow-x:auto; }
.workspace-nav a { position:relative; flex:none; padding:12px 1px 11px; text-decoration:none; color:var(--muted); font-size:14px; font-weight:500; border-bottom:2px solid transparent; white-space:nowrap; }
.workspace-nav a:hover,.workspace-nav a[aria-current="page"] { color:var(--accent); }
.workspace-nav a[aria-current="page"] { border-color:var(--accent); font-weight:600; }
.workspace { min-width:0; }
.section-panel { min-width:0; padding:24px 0 26px; }
.section-panel + .section-panel:not([hidden]) { border-top:1px solid var(--line); }
.section-header { display:flex; align-items:start; justify-content:space-between; gap:16px; margin-bottom:16px; }
.section-header h2 { font:600 34px/1.06 var(--display); letter-spacing:-.015em; margin:0; }
.section-header p { margin:5px 0 0; max-width:68ch; color:var(--muted); font-size:14px; }
.section-header > .badge { margin-top:5px; }
.filters { display:flex; flex-wrap:wrap; justify-content:flex-end; gap:8px; min-width:0; }
input, select { color:var(--text); font-size:14px; background:var(--surface); border:1px solid #cdcfd1; border-radius:0; padding:8px 10px; min-height:44px; min-width:0; }
input::placeholder { color:#6c7a84; }
.table-wrap { overflow:auto; max-width:100%; border-top:1px solid var(--line); border-bottom:1px solid var(--line); }
table { width:100%; border-collapse:collapse; text-align:left; font-size:13px; }
.incident-table { min-width:720px; }
th { padding:10px 12px; color:var(--muted); background:var(--subtle); font-size:12px; font-weight:600; text-align:left; white-space:nowrap; }
td { padding:13px 12px; border-top:1px solid var(--line-soft); color:var(--text); vertical-align:top; overflow-wrap:anywhere; }
td:first-child { min-width:180px; }
tr[data-incident-id] { cursor:pointer; }
tr[data-incident-id]:hover { background:#fbfbfb; }
tr.selected { background:#fbfbfb; }
tr.selected td:first-child { border-left:2px solid var(--text); }
.row-select { display:block; border:0;background:none;color:var(--accent); padding:0; font:600 13px/1.4 var(--sans); text-align:left; overflow-wrap:anywhere; text-decoration:underline; text-decoration-thickness:1px; text-underline-offset:2px; }
.report-layout { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,300px); gap:28px; min-width:0; }
.report-body { min-width:0; }
.report-item + .report-item { margin-top:23px; padding-top:19px; border-top:1px solid var(--line-soft); }
.report-item h3,.report-aside h3,.evidence-heading { font:600 23px/1.12 var(--display); margin:0 0 8px; }
.report-item p,.report-aside p { margin:0; line-height:1.65; overflow-wrap:anywhere; }
.root-cause { font-size:18px; font-weight:600; letter-spacing:-.15px; line-height:1.48 !important; max-width:68ch; }
.report-aside { border-left:1px solid var(--line); padding-left:24px; min-width:0; }
.report-aside .estimate { color:var(--text); font:600 34px/1 var(--display); font-variant-numeric:tabular-nums; margin:5px 0; }
.report-aside .quiet, .quiet { color:var(--muted); font-size:12px; }
.report-aside dl, .trace-list { margin:20px 0 0; display:grid; grid-template-columns:minmax(0,110px) minmax(0,1fr); gap:10px 9px; border-top:1px solid var(--line-soft); padding-top:16px; }
dt { color:var(--muted); font-size:12px; }
dd { margin:0; font-size:12px; font-weight:550; overflow-wrap:anywhere; font-variant-numeric:tabular-nums; }
.diagnostics { padding:0 0 0 1.4em; margin:0; }
.diagnostics li + li { margin-top:8px; }
.diagnostics li { padding-left:3px; overflow-wrap:anywhere; }
.inline-links { display:flex; flex-wrap:wrap; gap:12px 20px; margin:19px 0 0; font-size:13px; font-weight:600; }
.overview-result { display:grid; grid-template-columns:minmax(0,1.3fr) minmax(0,.7fr); gap:58px; }
.overview-result .result-copy { min-width:0; }
.overview-result p { margin:5px 0 0; line-height:1.6; overflow-wrap:anywhere; }
.overview-result .result-side { border-left:0; padding-left:0; border-top:1px solid var(--line); padding-top:12px; }
.overview-result .result-side p { color:var(--muted); font-size:13px; }
.overview-result .result-side strong { display:block; font-size:16px; margin-top:6px; }
.timeline-list { border-top:1px solid var(--line); }
.timeline-item { display:grid; grid-template-columns:34px minmax(160px,1fr) minmax(100px,.8fr) minmax(80px,.5fr) auto; align-items:center; gap:12px; padding:14px 2px; border-bottom:1px solid var(--line-soft); min-width:0; }
.timeline-index { font:600 13px var(--sans); color:var(--muted); }
.timeline-title { margin:0; font-weight:600; overflow-wrap:anywhere; }
.timeline-meta { color:var(--muted); font-size:12px; font-variant-numeric:tabular-nums; }
.timeline-head { font-size:12px;color:var(--muted);font-weight:600;background:var(--subtle);padding:10px 2px; }
.evidence-list h3 { margin:22px 0 9px; }
.evidence-list h3:first-child { margin-top:0; }
details { border-top:1px solid var(--line-soft); min-width:0; }
details:last-child { border-bottom:1px solid var(--line-soft); }
details summary { display:flex; gap:12px; align-items:start; justify-content:space-between; cursor:pointer; padding:13px 0; list-style:none; color:var(--text); font-size:13px; font-weight:600; overflow-wrap:anywhere; }
details summary::after { content:"+"; font:600 20px/1 var(--sans);color:var(--accent); margin-left:auto; }
details[open] > summary::after { content:"−"; }
details summary::-webkit-details-marker { display:none; }
details summary span { min-width:0; }
details summary .summary-note { color:var(--muted); font-size:12px; font-weight:400; text-align:right; white-space:normal; }
.details-body { padding:0 0 14px; min-width:0; }
.details-body p { margin:0 0 10px; overflow-wrap:anywhere; }
.details-body .table-wrap { max-height:380px; }
.details-body table { min-width:560px; }
.details-body table th { position:sticky; top:0; z-index:1; }
.details-body table td:first-child { min-width:80px; }
.details-body table td { padding:10px 12px; }
.technical-context { margin-top:24px; }
pre { overflow:auto; max-width:100%; max-height:320px; border:1px solid var(--line); background:white; padding:12px; font:12px/1.5 var(--mono); margin:9px 0; color:var(--text); }
.trace-list { margin:0 0 20px; padding:0;border-top:0;grid-template-columns:170px minmax(0,1fr); max-width:760px; }
.empty-state { padding:20px 0; color:var(--muted); border-top:1px solid var(--line); }
.empty-state strong { display:block; color:var(--text); margin-bottom:4px; }
.workspace-footer { color:var(--muted); font-size:12px; padding:16px 0; border-top:1px solid var(--line); }
 .app-header { height:52px; }
.main-panel { max-width:1200px; padding-top:22px; }
.incident-context { grid-template-columns:minmax(0,1fr) auto; gap:24px; padding-bottom:12px; }
.incident-context h1 { font:600 40px/1.1 var(--display); letter-spacing:-.01em; margin:0 0 5px; }
.incident-context h2 { font:600 16px/1.35 var(--sans); margin:0 0 6px; }
.incident-context p { font-size:14px; max-width:80ch; }
.incident-meta { margin-bottom:5px; }
.incident-actions { padding:20px 0 0; align-self:center; }
.topbar-actions { gap:13px; }
.button.ghost { border:0; padding:8px 0; text-decoration:underline; text-underline-offset:4px; }
.topbar-actions .primary { order:-1; }
.run-line { margin:0 0 13px; color:var(--muted); font-size:12px; }
.workspace-nav { gap:28px; border-top:1px solid var(--line); }
.workspace-nav a { padding:10px 1px 9px; }
.section-panel { padding:22px 0; }
.section-header h2 { font-size:28px; }
#overview { display:grid; grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr); gap:34px; align-items:start; }
.observed-metric { min-width:0; border-top:0; border-bottom:0; padding:0; }
.chart-heading { display:flex; align-items:start; justify-content:space-between; gap:12px; }
.chart-heading h2 { font:600 26px/1.1 var(--display); margin:0; }
.chart-heading p { font-size:12px; color:var(--muted); margin:4px 0 0; }
.chart-heading a { flex:none; font-size:12px; text-underline-offset:3px; margin-top:5px; }
.latency-plot { display:block; width:100%; height:auto; margin:9px 0 0; }
.plot-labels { fill:var(--muted); font:12px var(--sans); }
.chart-caption { color:var(--muted); font-size:12px; display:flex; flex-direction:column; gap:3px; }
.deploy-key { color:var(--text); font-weight:600; }
.deploy-key:before { content:""; display:inline-block; width:6px; height:6px; margin-right:6px; background:var(--marker); vertical-align:2px; }
.aggregate-line { color:var(--muted); font-size:12px; padding-top:9px; border-top:1px solid var(--line); margin:10px 0 0; }
.overview-result { display:block; }
.overview-result .result-side { margin-top:14px; border-top:1px solid var(--line); padding-top:12px; }
.overview-result p { font-size:14px; }
.overview-result .root-cause { font-size:16px; }
.overview-result .result-copy .metric-label { font:600 24px/1.1 var(--display); text-transform:none; letter-spacing:0; color:var(--text); }
.overview-result .result-side .metric-label { text-transform:none; letter-spacing:0; font-size:12px; }
.inline-links { margin:12px 0 0; }
.review-note { margin-top:14px; padding-top:10px; font-size:12px; }
.session-details { border-top:1px solid var(--line); margin-bottom:0; }
.session-details summary { font-size:13px; }
.session-details p { margin:10px 0 15px; font-size:12px; }
.session-details .status-grid { display:flex; flex-wrap:wrap; gap:8px 20px; }
.status-item strong,.status-item,.system-health h2 { font-size:12px; }
@media (max-width:1000px) {
  .summary-strip { grid-template-columns:1fr; }
  .system-health { border-left:0; border-top:1px solid var(--line);display:flex;align-items:center;gap:15px; }
  .system-health h2 { flex:none;margin:0; }
  .status-grid { display:flex;flex-wrap:wrap;gap:7px 15px; }
  .incident-context { grid-template-columns:minmax(0,1fr) minmax(0,280px); gap:16px; }
}
@media (max-width:680px) {
  .app-header { min-height:59px;height:auto;padding:12px 14px;gap:11px; }
  .brand { gap:8px; }
  .brand strong { font-size:24px; }
  .brand-divider,.brand-context { display:none; }
  .environment { font-size:11px; line-height:1.35; }
  .main-panel { padding:16px 18px; }
  .recorded-notice { display:block;padding:0 0 13px; margin-bottom:15px; }
  .recorded-notice a { display:inline-block; margin-top:7px; }
  .breadcrumb { margin-bottom:13px; }
  .incident-context { grid-template-columns:minmax(0,1fr);gap:7px;padding-bottom:8px; }
  .incident-context h1 { font-size:34px; margin-bottom:4px; }
  .incident-context h2 { font-size:14px; }
  .incident-actions { padding:3px 0 0;text-align:left; }
  .topbar-actions { justify-content:flex-start; }
  .metric-grid { display:flex; gap:14px 22px; padding:12px 0; }
  .metric-block { padding:0; }
  .metric-block:nth-child(2) { border-right:0; }

  .metric-value { font-size:24px; }
  .system-health { display:block;padding:11px 0; }
  .system-health h2 { margin:0 0 6px; }
  .workspace-nav { display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0;overflow:visible; }
  .workspace-nav a { font-size:13px; min-width:0;text-align:center;padding:11px 2px;white-space:normal; }
  .section-panel { padding:15px 0; }
  .section-header { flex-direction:column; gap:10px; }
  .section-header h2 { font-size:29px; }
  .filters { width:100%;justify-content:flex-start; }
  .filters input { width:100%; }
  #overview { grid-template-columns:minmax(0,1fr); gap:20px; }
  .report-layout { grid-template-columns:minmax(0,1fr);gap:20px; }
  .incident-actions .quiet { margin:2px 0 0; }
  .run-line { margin-bottom:9px; }
  .chart-heading h2 { font-size:24px; }
  .report-aside,.overview-result .result-side { border-left:0; padding:17px 0 0;border-top:1px solid var(--line); }
  .timeline-item { grid-template-columns:26px minmax(0,1fr) auto; gap:4px 10px; }
  .timeline-item .timeline-time { grid-column:2; grid-row:2; }
  .timeline-item .timeline-duration { grid-column:2; grid-row:3; }
  .timeline-item .badge { grid-column:3;grid-row:1; }
  .timeline-head { display:none; }
  .trace-list { grid-template-columns:90px minmax(0,1fr); }
  details summary { flex-wrap:wrap; gap:5px 9px; }
  details summary .summary-note { text-align:left; }
}
/* Motion communicates one action only: the arrival of saved observations,
   a changed tab, and the response to a disclosure. Values never move. */
.latency-plot circle { transform-box:fill-box; transform-origin:center; }
.workspace-nav a { transition:color 120ms ease-out,border-color 120ms ease-out; }
details summary::after { transition:transform 120ms cubic-bezier(.22,1,.36,1); }
details summary:active::after { transform:scale(.88); }
@keyframes reveal-evidence { from { opacity:.88; } to { opacity:1; } }
details[open] > .details-body { animation:reveal-evidence 140ms ease-out; }
.button.primary:active { background:#3c3f42; }
@media (prefers-reduced-motion: reduce) { *,*::before,*::after { transition:none !important; animation:none !important; } }
`;
