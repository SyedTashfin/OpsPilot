export const dashboardStyles = String.raw`
:root {
  color-scheme: light;
  --page: #f5f6f7;
  --surface: #fff;
  --subtle: #f8f9fa;
  --line: #dce1e5;
  --line-soft: #e9ecef;
  --text: #19242d;
  --muted: #53636e;
  --accent: #214f79;
  --accent-light: #edf4fa;
  --green: #266849;
  --amber: #825314;
  --red: #943d32;
  --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
}
* { box-sizing: border-box; }
[hidden] { display: none !important; }
body { margin: 0; min-width: 0; font: 14px/1.5 var(--sans); color: var(--text); background: var(--page); -webkit-font-smoothing: antialiased; }
button, input, select { font: inherit; }
button, a, summary { -webkit-tap-highlight-color: transparent; }
button { cursor: pointer; }
a { color: var(--accent); }
:focus-visible { outline: 2px solid #2d6796; outline-offset: 3px; }
button:disabled { opacity: .58; cursor: not-allowed; }
.app-header { height: 60px; padding: 0 max(24px, calc((100vw - 1200px) / 2)); display: flex; justify-content: space-between; align-items: center; gap: 16px; background: var(--surface); border-bottom: 1px solid var(--line); }
.brand { display:flex; align-items:center; gap: 11px; min-width:0; color: var(--text); }
.brand strong { font-size: 19px; font-weight: 700; letter-spacing: -.5px; }
.brand-mark { display: grid; place-items:center; width: 30px;height:30px;background:var(--accent); color:#fff; border-radius:5px; flex:none; }
.brand-divider { height: 22px; width:1px; background:var(--line); margin:0 3px; }
.brand-context { color:var(--muted); font-size:13px; }
.environment { display:flex; align-items:center; gap:8px; color:var(--muted); font-size:12px; text-align:right; }
.status-dot { display:inline-block; flex:0 0 auto; width:7px; height:7px; border-radius:50%; background:#87939a; }
.status-dot.success { background:var(--green); }
.status-dot.warn { background:#ae791f; }
.status-dot.error { background:var(--red); }
.main-panel { max-width:1248px; padding: 26px 24px 24px; margin:auto; min-width:0; }
 .recorded-notice { display:flex; align-items:center; justify-content:space-between; gap:18px; padding:11px 14px; margin:0 0 16px; border-left:3px solid var(--accent); background:var(--surface); }
.recorded-notice strong { font-size:14px; }
.recorded-notice p { margin:2px 0 0; color:var(--muted); font-size:12px; max-width:790px; }
.recorded-notice a { flex:none; font-size:12px; font-weight:600; }
.review-note { border-left:3px solid #ae791f; background:#fff8ec; padding:10px 12px; margin:18px 0 0; color:#64430f; font-size:13px; }
.review-note p { margin:4px 0 0; overflow-wrap:anywhere; }
.evidence-list > .review-note { margin:0 0 18px; }
.diagnostic-disclaimer { margin-top:9px !important; }
.breadcrumb { font-size:12px; color:var(--muted); margin:0 0 18px; }
.breadcrumb span:not(:last-child) { margin:0 7px; color:#8b969e; }
.breadcrumb span:last-child { color:var(--text); overflow-wrap:anywhere; }
.incident-context { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,310px); align-items:start; gap:24px; padding-bottom:22px; }
.incident-meta { display:flex; flex-wrap:wrap; gap:9px; align-items:center; font-size:12px; color:var(--muted); min-height:23px; margin-bottom:9px; }
.incident-context h1 { font-size:29px; font-weight:660; letter-spacing:-.7px; line-height:1.2; margin:0; overflow-wrap:anywhere; }
.incident-context h2 { font-size:17px; font-weight:550; margin:5px 0 6px; line-height:1.4; overflow-wrap:anywhere; }
.incident-context p { margin:0; color:var(--muted); max-width:720px; overflow-wrap:anywhere; }
.incident-actions { padding-top: 21px; text-align:right; min-width:0; }
.topbar-actions { display:flex; justify-content:flex-end; align-items:center; gap:9px; flex-wrap:wrap; }
.button { font-size:13px; font-weight:600; border:1px solid var(--line); border-radius:5px; padding:9px 13px; min-height:39px; color:var(--text); background:var(--surface); transition:background .15s, border-color .15s; white-space:nowrap; }
.button.primary { background:var(--accent); border-color:var(--accent); color:#fff; }
.button.primary span { margin-right:4px; font-size:11px; }
.button.primary:hover:not(:disabled) { background:#174162; }
.button.ghost:hover:not(:disabled) { background:#f0f3f5; }
a.button { text-decoration:none; display:inline-flex; align-items:center; }
.incident-actions .quiet { margin:9px 0 0; font-size:12px; }
.alert-region { text-align:left; }
.alert { margin-top:10px; padding:9px 11px; border-left:3px solid #ae791f; background:#fff6e8; color:#6c430d; font-size:13px; }
.alert.error { border-color:var(--red); background:#fff2ee;color:var(--red); }
.badge { display:inline-flex; align-items:center; gap:5px; color:var(--muted); font-size:12px; font-weight:600; line-height:1.2; text-transform:none; white-space:nowrap; }
.badge::before { content:""; width:6px; height:6px; background:currentColor; border-radius:50%; flex:none; }
.badge.success { color:var(--green); }
.badge.error { color:var(--red); }
.badge.warn { color:var(--amber); }
.badge.severity { padding:3px 7px; border-radius:3px; border:1px solid currentColor; letter-spacing:.01em; }
.badge.severity::before { display:none; }
.badge.muted { color:var(--muted); }
.summary-strip { background:var(--surface); border:1px solid var(--line); border-radius:6px; display:grid; grid-template-columns:minmax(0,1fr) 270px; margin-bottom:18px; min-width:0; }
.metric-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); min-width:0; }
.metric-block { min-width:0; padding:17px 19px; border-right:1px solid var(--line-soft); }
.metric-block:last-child { border-right:0; }
.metric-label { color:var(--muted); font-size:12px; font-weight:550; display:block; }
.metric-value { margin-top:5px; color:var(--text); font-size:20px; font-weight:650; letter-spacing:-.25px; line-height:1.25; overflow-wrap:anywhere; font-variant-numeric:tabular-nums; }
.metric-footnote { color:var(--muted); font-size:12px; line-height:1.4; margin-top:5px; overflow-wrap:anywhere; }
.system-health { border-left:1px solid var(--line); min-width:0; padding:12px 16px; }
.system-health h2 { margin:0 0 7px; font-size:12px;color:var(--muted);font-weight:600; }
.status-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px 12px; }
.status-item { display:flex; flex-wrap:wrap; align-items:center; gap:5px; min-width:0; font-size:11px; color:var(--muted); }
.status-item strong { font-size:11px; color:var(--text); font-weight:550; overflow-wrap:anywhere; }
.status-item.wide { grid-column:1/-1; }
.workspace-nav { width:100%; min-width:0; display:flex; gap:20px; border-bottom:1px solid var(--line); overflow-x:auto; scrollbar-width:thin; }
.workspace-nav a { position:relative; flex:none; padding:12px 1px 11px; text-decoration:none; color:var(--muted); font-size:14px; font-weight:550; border-bottom:2px solid transparent; white-space:nowrap; transition:color .15s,border-color .15s; }
.workspace-nav a:hover,.workspace-nav a[aria-current="page"] { color:var(--accent); }
.workspace-nav a[aria-current="page"] { border-color:var(--accent); font-weight:650; }
.workspace { background:var(--surface); border:1px solid var(--line); border-top:0; border-radius:0 0 6px 6px; min-width:0; }
.section-panel { min-width:0; padding:22px 24px; }
.section-panel + .section-panel:not([hidden]) { border-top:1px solid var(--line); }
.section-header { display:flex; align-items:start; justify-content:space-between; gap:16px; margin-bottom:16px; }
.section-header h2 { font-size:19px; font-weight:650; letter-spacing:-.35px; margin:0; line-height:1.3; }
.section-header p { margin:4px 0 0; max-width:720px; color:var(--muted); font-size:13px; }
.section-header > .badge { margin-top:5px; }
.filters { display:flex; flex-wrap:wrap; justify-content:flex-end; gap:8px; min-width:0; }
input, select { color:var(--text); font-size:13px; background:var(--surface); border:1px solid #cfd7dc; border-radius:5px; padding:8px 10px; min-height:39px; min-width:0; }
input::placeholder { color:#6c7a84; }
.table-wrap { overflow:auto; max-width:100%; border-top:1px solid var(--line); border-bottom:1px solid var(--line); }
table { width:100%; border-collapse:collapse; text-align:left; font-size:13px; }
.incident-table { min-width:720px; }
th { padding:10px 12px; color:var(--muted); background:var(--subtle); font-size:12px; font-weight:600; text-align:left; white-space:nowrap; }
td { padding:13px 12px; border-top:1px solid var(--line-soft); color:var(--text); vertical-align:top; overflow-wrap:anywhere; }
td:first-child { min-width:180px; }
tr[data-incident-id] { cursor:pointer; }
tr[data-incident-id]:hover { background:#f5f7f9; }
tr.selected { background:var(--accent-light); }
tr.selected td:first-child { box-shadow:inset 3px 0 var(--accent); }
.row-select { display:block; border:0;background:none;color:var(--accent); padding:0; font:600 13px/1.4 var(--sans); text-align:left; overflow-wrap:anywhere; text-decoration:underline; text-decoration-thickness:1px; text-underline-offset:2px; }
.report-layout { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,300px); gap:28px; min-width:0; }
.report-body { min-width:0; }
.report-item + .report-item { margin-top:23px; padding-top:19px; border-top:1px solid var(--line-soft); }
.report-item h3,.report-aside h3,.evidence-heading { font-size:14px; font-weight:650; margin:0 0 7px; }
.report-item p,.report-aside p { margin:0; line-height:1.65; overflow-wrap:anywhere; }
.root-cause { font-size:17px; font-weight:560; letter-spacing:-.15px; line-height:1.5 !important; }
.report-aside { border-left:1px solid var(--line); padding-left:24px; min-width:0; }
.report-aside .estimate { color:var(--text); font-size:26px; font-weight:650; font-variant-numeric:tabular-nums; margin:3px 0; }
.report-aside .quiet, .quiet { color:var(--muted); font-size:12px; }
.report-aside dl, .trace-list { margin:20px 0 0; display:grid; grid-template-columns:minmax(0,110px) minmax(0,1fr); gap:10px 9px; border-top:1px solid var(--line-soft); padding-top:16px; }
dt { color:var(--muted); font-size:12px; }
dd { margin:0; font-size:12px; font-weight:550; overflow-wrap:anywhere; font-variant-numeric:tabular-nums; }
.diagnostics { padding:0 0 0 1.4em; margin:0; }
.diagnostics li + li { margin-top:8px; }
.diagnostics li { padding-left:3px; overflow-wrap:anywhere; }
.inline-links { display:flex; flex-wrap:wrap; gap:12px 20px; margin:19px 0 0; font-size:13px; font-weight:600; }
.overview-result { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,290px); gap:24px; }
.overview-result .result-copy { min-width:0; }
.overview-result p { margin:5px 0 0; line-height:1.6; overflow-wrap:anywhere; }
.overview-result .result-side { border-left:1px solid var(--line); padding-left:22px; }
.overview-result .result-side p { color:var(--muted); font-size:13px; }
.overview-result .result-side strong { display:block; font-size:15px; }
.timeline-list { border-top:1px solid var(--line); }
.timeline-item { display:grid; grid-template-columns:34px minmax(160px,1fr) minmax(100px,.8fr) minmax(80px,.5fr) auto; align-items:center; gap:12px; padding:14px 2px; border-bottom:1px solid var(--line-soft); min-width:0; }
.timeline-index { font:600 12px var(--mono); color:var(--muted); }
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
pre { overflow:auto; max-width:100%; max-height:320px; border:1px solid var(--line); background:var(--subtle); padding:12px; font:12px/1.5 var(--mono); margin:9px 0; border-radius:4px; color:var(--text); }
.trace-list { margin:0 0 20px; padding:0;border-top:0;grid-template-columns:170px minmax(0,1fr); max-width:760px; }
.empty-state { background:var(--subtle); padding:20px; color:var(--muted); border-left:3px solid var(--line); }
.empty-state strong { display:block; color:var(--text); margin-bottom:4px; }
.workspace-footer { color:var(--muted); font-size:12px; padding:14px 0; }
@media (max-width:1000px) {
  .summary-strip { grid-template-columns:1fr; }
  .system-health { border-left:0; border-top:1px solid var(--line);display:flex;align-items:center;gap:15px; }
  .system-health h2 { flex:none;margin:0; }
  .status-grid { display:flex;flex-wrap:wrap;gap:7px 15px; }
  .incident-context { grid-template-columns:minmax(0,1fr) minmax(0,280px); gap:18px; }
}
@media (max-width:680px) {
  .app-header { min-height:59px;height:auto;padding:12px 14px;gap:11px; }
  .brand { gap:8px; }
  .brand strong { font-size:17px; }
  .brand-divider,.brand-context { display:none; }
  .environment { font-size:11px; line-height:1.35; }
  .main-panel { padding:17px 14px; }
  .recorded-notice { display:block;padding:10px 12px; }
  .recorded-notice a { display:inline-block; margin-top:7px; }
  .breadcrumb { margin-bottom:13px; }
  .incident-context { grid-template-columns:minmax(0,1fr);gap:13px;padding-bottom:16px; }
  .incident-context h1 { font-size:24px; }
  .incident-context h2 { font-size:15px; }
  .incident-actions { padding:0;text-align:left; }
  .topbar-actions { justify-content:flex-start; }
  .metric-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .metric-block { padding:13px; }
  .metric-block:nth-child(2) { border-right:0; }
  .metric-block:nth-child(-n+2) { border-bottom:1px solid var(--line-soft); }
  .metric-value { font-size:18px; }
  .system-health { display:block;padding:11px 13px; }
  .system-health h2 { margin:0 0 6px; }
  .workspace-nav { display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0;overflow:visible; }
  .workspace-nav a { font-size:13px; min-width:0;text-align:center;padding:9px 2px;white-space:normal; }
  .section-panel { padding:18px 14px; }
  .section-header { flex-direction:column; gap:10px; }
  .section-header h2 { font-size:18px; }
  .filters { width:100%;justify-content:flex-start; }
  .filters input { width:100%; }
  .report-layout,.overview-result { grid-template-columns:minmax(0,1fr);gap:20px; }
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
@media (prefers-reduced-motion: reduce) { *,*::before,*::after { transition:none !important; } }
`;
