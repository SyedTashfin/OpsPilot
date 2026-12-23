export const clientScript = String.raw`
const config = window.__OPSPILOT_CONFIG__ ?? { apiBaseUrl: 'http://localhost:4000', langfuseBaseUrl: 'http://localhost:3001' };
const recordedMode=config.mode==='recorded'||document.body.dataset.mode==='recorded';
let recordedPromise=null;
const state = {
  recordedFixture: null,
  incidents: [], selectedIncidentId: null, currentInvestigation: null, report: null,
  loadedInvestigations: new Map(), apiHealth: null, llmStatus: null,
  search: '', severity: 'all', loading: false, running: false,
};
const routes = new Set(['overview','incidents','investigation','timeline','evidence','langfuse']);
const toolLabels = { query_logs:'Query logs', query_metrics:'Query metrics', get_deployments:'Get deployments', search_runbooks:'Search runbooks' };
const $ = (id) => document.getElementById(id);
const escapeHtml = (value) => String(value ?? '').replace(/[&<>'"]/g, (char) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":'&#39;', '"':'&quot;' }[char]));
const formatDate = (value) => { const date = value ? new Date(value) : null; return date && !Number.isNaN(date.getTime()) ? new Intl.DateTimeFormat('en', {dateStyle:'medium',timeStyle:'short'}).format(date) : '—'; };
const formatMs = (value) => typeof value === 'number' && Number.isFinite(value) ? (value >= 1000 ? (value / 1000).toFixed(value % 1000 === 0 ? 0 : 2) + ' s' : value + ' ms') : '—';
const percent = (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1 ? Math.round(value * 100) + '%' : '—';
const valueText = (value) => value == null ? '—' : typeof value === 'object' ? JSON.stringify(value) : typeof value === 'number' && Number.isFinite(value) ? String(Number(value.toFixed(3))) : String(value);
const monoJson = (value) => '<pre tabindex="0">' + escapeHtml(JSON.stringify(value ?? null, null, 2)) + '</pre>';
const titleCase = (s) => String(s ?? '').replace(/[-_]/g,' ').replace(/^./, c=>c.toUpperCase());
const selectedIncident = () => state.incidents.find(i=>i.id===state.selectedIncidentId);
const selectedInvestigation = () => state.currentInvestigation?.incidentId===state.selectedIncidentId ? state.currentInvestigation : null;
const selectedReport = () => selectedInvestigation() ? state.report : null;
const emptyState = (title, hint) => '<div class="empty-state"><strong>' + escapeHtml(title) + '</strong>' + escapeHtml(hint) + '</div>';
const toArray = (v) => Array.isArray(v) ? v : [];

// The public build accepts exactly one same-origin recorded-data file. It has no
// live API, permits GET-only calls, and rejects anything outside the read model.
async function getRecordedFixture() {
  if (!recordedPromise) recordedPromise=(async()=>{
    const response=await fetch('./investigation.json',{method:'GET',credentials:'omit',cache:'no-cache'});
    if (!response.ok) throw new Error('Recorded investigation could not be loaded.');
    const fixture=await response.json();
    if (fixture?.schemaVersion!==1 || fixture.incident?.metadata?.synthetic!==true ||
      !fixture.investigation?.id || fixture.investigation.incidentId!==fixture.incident.id ||
      fixture.report?.investigationId!==fixture.investigation.id || fixture.report.incidentId!==fixture.incident.id ||
      fixture.investigation.status!=='completed' || fixture.report.status!=='completed' || !Array.isArray(fixture.toolCalls)) {
      throw new Error('Recorded investigation fixture is invalid.');
    }
    state.recordedFixture=fixture;
    return fixture;
  })();
  return recordedPromise;
}
async function readRecorded(path, options) {
  if ((options?.method??'GET').toUpperCase()!=='GET') throw new Error('The public recorded demo is read-only.');
  const fixture=await getRecordedFixture();
  const saved=fixture.investigation, report=fixture.report;
  const base='/api/investigations/'+encodeURIComponent(saved.id);
  if (path==='/api/health') return {mode:'recorded'};
  if (path==='/api/llm/status') return {provider:saved.provider,model:saved.model,mode:'recorded'};
  if (path==='/api/incidents') return {items:[fixture.incident]};
  if (path===base+'/report') return report;
  if (path===base) {
    // The exported evidence retains the validated report fields, not the prompt
    // or an independent generation timestamp. Never invent those missing data.
    const final={};
    for (const key of ['summary','probableRootCause','confidence','evidence','citedRunbooks','recommendedNextDiagnostics']) final[key]=report[key];
    return {...saved,...report,toolCalls:fixture.toolCalls,steps:[{stepType:'final',content:JSON.stringify(final)}]};
  }
  throw new Error('This record does not exist in the public demo.');
}
async function api(path, options) {
  if (recordedMode) return readRecorded(path,options);
  const response = await fetch(config.apiBaseUrl.replace(/\/$/, '') + path, { headers:{'content-type':'application/json'}, ...options });
  if (!response.ok) throw new Error(path + ' failed: ' + response.status);
  return response.json();
}
function showAlert(message, tone = 'warn') { $('alertRegion').innerHTML = '<div class="alert ' + tone + '">' + escapeHtml(message) + '</div>'; }
function clearAlert() { $('alertRegion').innerHTML = ''; }
function rememberInvestigation(detail, report) {
  state.loadedInvestigations.set(detail.incidentId, {detail,report});
  state.currentInvestigation=detail; state.report=report; state.selectedIncidentId=detail.incidentId;
}
function updateUrl(route, replace = false) {
  const url = new URL(location.href);
  const inv = selectedInvestigation();
  if (inv?.id) url.searchParams.set('investigationId',inv.id); else url.searchParams.delete('investigationId');
  url.hash=route;
  if (replace) history.replaceState(null,'',url); else history.pushState(null,'',url);
  renderNavigation();
}
async function loadInvestigation(investigationId) {
  const [detail, report] = await Promise.all([
    api('/api/investigations/' + encodeURIComponent(investigationId)),
    api('/api/investigations/' + encodeURIComponent(investigationId) + '/report'),
  ]);
  rememberInvestigation(detail,report);
}
async function loadDashboard() {
  if (state.loading || state.running) return;
  clearAlert(); state.loading=true; if(recordedMode) recordedPromise=null; renderAll();
  try {
    const [health,llm,incidentsResponse] = await Promise.all([
      api('/api/health').catch(e=>({error:e.message})),
      api('/api/llm/status').catch(e=>({error:e.message})),
      api('/api/incidents'),
    ]);
    state.apiHealth=health; state.llmStatus=llm;
    state.incidents=toArray(incidentsResponse.items);
    if (!selectedIncident()) state.selectedIncidentId=state.incidents[0]?.id ?? null;
    const cached=state.loadedInvestigations.get(state.selectedIncidentId);
    state.currentInvestigation=cached?.detail ?? null; state.report=cached?.report ?? null;
    const linkedId=new URLSearchParams(location.search).get('investigationId');
    if(recordedMode) {
      const fixture=await getRecordedFixture();
      await loadInvestigation(fixture.investigation.id);
      if(linkedId) updateUrl(currentRoute(),true);
    } else if (linkedId) await loadInvestigation(linkedId);
  } catch(error) {
    showAlert(error instanceof Error ? error.message : 'Failed to load dashboard.', 'error');
  } finally { state.loading=false; renderAll(); }
}
async function runInvestigation() {
  if (recordedMode) return;
  if (state.running || state.loading) return;
  if (!state.selectedIncidentId) { showAlert('No incident is available to investigate. Seed telemetry first.'); return; }
  state.running=true; clearAlert(); renderAll();
  const incidentId=state.selectedIncidentId;
  try {
    const result=await api('/api/incidents/' + encodeURIComponent(incidentId) + '/investigations', {method:'POST',body:'{}'});
    await loadInvestigation(result.investigationId);
    updateUrl('investigation',true);
  } catch(error) { showAlert(error instanceof Error ? error.message : 'Investigation failed.', 'error'); }
  finally { state.running=false; renderAll(); }
}
function statusTone(value) {
  const s=String(value??'').toLowerCase();
  if (['error','failed','failure','unavailable','sev1'].includes(s)) return 'error';
  if (['degraded','running','detected','sev2','sev3','pending'].includes(s)) return 'warn';
  if (['ok','ready','connected','completed','success','succeeded','available','resolved'].includes(s)) return 'success';
  return 'muted';
}
function statusPill(value, severity = false) {
  return '<span class="badge ' + statusTone(value) + (severity?' severity':'') + '">' + escapeHtml(value??'Unknown') + '</span>';
}
function statusItem(label,value,wide=false) {
  return '<div class="status-item' +(wide?' wide':'')+'"><span class="status-dot '+statusTone(value)+'" aria-hidden="true"></span><span>'+escapeHtml(label)+'</span><strong>'+escapeHtml(value)+'</strong></div>';
}
function renderStatus() {
  if(recordedMode) {
    const inv=selectedInvestigation();
    $('systemStatus').innerHTML=statusItem('Data',inv?'Recorded':'Not loaded')+statusItem('Mode','Read-only')+statusItem('Live inference','Off',true)+statusItem('Trace','Not recorded',true)+
      '<div class="status-item wide"><span>Recorded model</span><strong>'+escapeHtml(inv?(inv.provider+' / '+inv.model):'—')+'</strong></div>';
    return;
  }
  const health=state.apiHealth ?? {}, llm=state.llmStatus ?? {};
  const apiStatus=health.error?'unavailable':health.status??'unknown';
  const dbStatus=health.services?.database ?? health.database ?? health.db ?? (health.error?'unavailable':'unknown');
  const modelStatus=llm.error?'unavailable':llm.health?.available===true?'available':llm.health?.available===false?'unavailable':'unknown';
  const traceId=selectedInvestigation()?.langfuseTraceId;
  const traceStatus=health.services?.langfuse==='error'?(traceId?'unavailable · trace stored':'unavailable (optional)'):(health.services?.langfuse ?? (traceId?'trace stored':'optional'));
  $('systemStatus').innerHTML=statusItem('API',apiStatus)+statusItem('Database',dbStatus)+statusItem('Model',modelStatus)+statusItem('Langfuse',traceStatus,true)+
    '<div class="status-item wide"><span>Provider</span><strong>'+escapeHtml((llm.provider??'unknown')+' / '+(llm.model??'unknown'))+'</strong></div>';
}
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
let lastAnimatedPlotKey=null, pendingPlotKey=null;
const activeMotion=new Set();
function animateElement(el,frames,options) {
  if(!el||reducedMotion.matches||typeof el.animate!=='function')return;
  const motion=el.animate(frames,{...options,easing:'cubic-bezier(.22,1,.36,1)'});
  activeMotion.add(motion);
  const cleanup=()=>activeMotion.delete(motion);
  motion.onfinish=cleanup; motion.oncancel=cleanup;
}
reducedMotion.addEventListener('change',event=>{if(event.matches)for(const motion of activeMotion)motion.cancel();});
function animatePlotOnce() {
  if(!pendingPlotKey||lastAnimatedPlotKey===pendingPlotKey||currentRoute()!=='overview')return;
  lastAnimatedPlotKey=pendingPlotKey;
  if(reducedMotion.matches)return;
  const plot=$('observedMetric'), points=Array.from(plot.querySelectorAll('circle'));
  const stagger=points.length>1?Math.min(28,320/(points.length-1)):0;
  points.forEach((point,index)=>animateElement(point,[{opacity:.68,transform:'scale(.84)'},{opacity:1,transform:'scale(1)'}],{duration:220,delay:index*stagger,fill:'backwards'}));
  animateElement(plot.querySelector('.deployment-marker'),[{opacity:.6},{opacity:1}],{duration:220});
}
function formatUtc(ms,seconds=false) { return new Date(ms).toISOString().slice(11,seconds?19:16); }
function renderObservedMetric(inv) {
  const calls=toArray(inv?.toolCalls), target=$('observedMetric');
  const logCall=calls.find(call=>call.toolName==='query_logs'&&call.status==='success');
  const points=toArray(logCall?.output).map(row=>({t:Date.parse(row.timestamp),value:row.attributes?.latencyMs,message:typeof row.message==='string'?row.message:''})).filter(row=>Number.isFinite(row.t)&&Number.isFinite(row.value)&&row.value>=0).sort((a,b)=>a.t-b.t);
  if(!points.length) { target.innerHTML='';target.hidden=true;pendingPlotKey=null;return; }
  const deploymentCall=calls.find(call=>call.toolName==='get_deployments'&&call.status==='success');
  const deployments=toArray(deploymentCall?.output).map(row=>({t:Date.parse(row.deployedAt),version:typeof row.version==='string'?row.version:''})).filter(row=>Number.isFinite(row.t)&&row.t<=points[points.length-1].t).sort((a,b)=>b.t-a.t);
  const release=deployments[0], start=Math.min(points[0].t,release?.t??points[0].t), end=points[points.length-1].t;
  const maxValue=Math.max(...points.map(point=>point.value)), maxY=Math.max(1000,Math.ceil(maxValue/1000)*1000);
  const x=t=>42+((t-start)/Math.max(end-start,1))*382, y=v=>145-(v/maxY)*113;
  const grid=[0,maxY/2,maxY].map(v=>'<line x1="42" x2="424" y1="'+y(v)+'" y2="'+y(v)+'" stroke="#e4e5e6"/><text x="35" y="'+(y(v)+4)+'" text-anchor="end">'+Math.round(v)+'</text>').join('');
  const times=[start,start+(end-start)/2,end].map((t,index)=>'<text x="'+x(t)+'" y="168" text-anchor="'+(index===0?'start':index===2?'end':'middle')+'">'+formatUtc(t)+'</text>').join('');
  const marker=release?'<g class="deployment-marker"><title>'+escapeHtml(release.version)+' deployment at '+formatUtc(release.t)+' UTC</title><line x1="'+x(release.t)+'" x2="'+x(release.t)+'" y1="27" y2="145" stroke="#16181a" stroke-dasharray="3 3"/><rect x="'+(x(release.t)-3)+'" y="22" width="6" height="6" fill="#f2c14e"/></g>':'';
  const marks=points.map(point=>'<circle cx="'+x(point.t)+'" cy="'+y(point.value)+'" r="3.1" fill="#16181a"><title>'+formatUtc(point.t,true)+' UTC · '+escapeHtml(String(point.value))+' ms · '+escapeHtml(point.message)+'</title></circle>').join('');
  const metrics=calls.find(call=>call.toolName==='query_metrics'&&call.status==='success');
  const range=toArray(metrics?.output).find(row=>row.metricName==='p95_latency_ms'&&row.unit==='ms'&&[row.min,row.max,row.avg,row.samples].every(Number.isFinite)&&row.min>=0&&row.max>=row.min&&row.samples>0);
  target.hidden=false;pendingPlotKey=inv?.id??null;
  target.innerHTML='<div class="chart-heading"><div><h2>Sampled log latencies</h2><p>'+points.length+' recorded log samples · UTC · milliseconds</p></div><a href="#evidence" data-go="evidence" data-scroll="true" data-source-logs="true">Source logs →</a></div><svg class="latency-plot" viewBox="0 0 440 182" role="img" aria-label="Recorded individual log event latencies, plotted by UTC timestamp. These are not p95 aggregates."><g class="plot-labels">'+grid+'<text x="42" y="16">ms</text>'+times+'</g>'+marker+marks+'</svg><div class="chart-caption">'+(release?'<span class="deploy-key">Deployment '+escapeHtml(release.version)+' · '+formatUtc(release.t)+' UTC</span>':'')+'<span>Dots are individual log events, not continuous traffic or p95.</span></div>'+(range?'<p class="aggregate-line">Separate p95 window summary: '+escapeHtml(String(range.min))+'–'+escapeHtml(String(range.max))+' ms; mean '+escapeHtml(String(range.avg))+' ms · '+escapeHtml(String(range.samples))+' samples. Aggregates, not chronology.</p>':'');
}
function renderContext() {
  const incident=selectedIncident(), inv=selectedInvestigation();
  $('incidentService').textContent=incident?titleCase(incident.serviceName):state.loading?'Loading incidents…':'Incident workspace';
  $('overview-title').textContent=incident?.title??(state.loading?'':'No incidents detected');
  $('heroReason').textContent=incident?.detectionReason??(state.loading?'':recordedMode?'The saved investigation is unavailable.':'Seed synthetic telemetry to start an investigation.');
  $('incidentMeta').innerHTML=incident?statusPill(String(incident.severity??'unknown').toUpperCase(),true)+statusPill(incident.status)+'<span>Detected '+escapeHtml(formatDate(incident.detectedAt))+'</span>':'';
  const run=$('runInvestigationButton'),refresh=$('refreshButton');
  if(run){run.disabled=state.running||state.loading||!incident;run.innerHTML=state.running?'Running…':'<span aria-hidden="true">▶</span> Run investigation';}
  refresh.disabled=state.running||state.loading; refresh.textContent=state.loading?'Loading…':recordedMode?'Reload record':'Refresh';
  $('actionNote').textContent=recordedMode?'Read-only · saved 23 Dec 2026':state.running?'Waiting for the API to return. Progress is not streamed.':inv?'Run again to request a new investigation.':'Four evidence queries, then one model call.';
  const calls=toArray(inv?.toolCalls);
  renderObservedMetric(inv);
  $('metricGrid').textContent=inv?titleCase(inv.status)+' · '+calls.length+' evidence queries · '+formatMs(inv.latencyMs)+' recorded workflow':state.running?'Investigation running…':'No report loaded';
}
function selectIncident(incidentId) {
  if (state.loading||state.running || !state.incidents.some(i=>i.id===incidentId)) return;
  state.selectedIncidentId=incidentId;
  const cached=state.loadedInvestigations.get(incidentId);
  state.currentInvestigation=cached?.detail??null; state.report=cached?.report??null;
  clearAlert(); updateUrl(currentRoute(),true); renderAll();
}
function renderIncidentRows() {
  const query=state.search.toLowerCase();
  const rows=state.incidents.filter(incident=>(state.severity==='all' || incident.severity===state.severity) && [incident.serviceName,incident.severity,incident.status,incident.title].join(' ').toLowerCase().includes(query));
  $('incidentRows').innerHTML=rows.map(incident=>{
    const inv=state.loadedInvestigations.get(incident.id)?.detail;
    const selected=incident.id===state.selectedIncidentId;
    return '<tr data-incident-id="'+escapeHtml(incident.id)+'"'+(selected?' class="selected"':'')+'><td><button class="row-select" type="button" aria-pressed="'+selected+'"'+((state.running||state.loading)?' disabled':'')+'>'+escapeHtml(incident.serviceName)+'</button><span class="metric-footnote">'+escapeHtml(incident.title)+'</span></td><td>'+statusPill(String(incident.severity??'unknown').toUpperCase(),true)+'</td><td>'+statusPill(incident.status)+'</td><td>'+escapeHtml(formatDate(incident.detectedAt))+'</td><td>'+statusPill(inv?.status??'Not loaded')+'</td></tr>';
  }).join('') || '<tr><td colspan="5">'+(state.loading?'Loading incidents…':'No incidents match the current filters.')+'</td></tr>';
  document.querySelectorAll('[data-incident-id]').forEach(row=>row.addEventListener('click',()=>selectIncident(row.getAttribute('data-incident-id'))));
}
function evidenceNote() {
  const note=recordedMode?state.recordedFixture?.validationNotes?.modelClaimCaveat:null;
  return note?'<aside class="review-note"><strong>Evidence check</strong><p>'+escapeHtml(note)+'</p></aside>':'';
}
function renderOverview() {
  const inv=selectedInvestigation(), report=selectedReport();
  if (!inv) { $('overviewResult').innerHTML=emptyState(state.running?'Investigation requested':'No report loaded', recordedMode?'Reload the recorded data to try again.':state.running?'The API will return the persisted report when complete.':'Select a detected incident and run an investigation.'); return; }
  $('overviewResult').innerHTML='<div class="overview-result"><div class="result-copy"><span class="metric-label">Probable root cause</span><p class="root-cause">'+escapeHtml(report?.probableRootCause??inv.probableRootCause??'No cause recorded.')+'</p><p>'+escapeHtml(report?.summary??inv.summary??'')+'</p><div class="inline-links"><a href="#investigation" data-go="investigation">Open report →</a><a href="#evidence" data-go="evidence">Inspect evidence →</a></div></div><div class="result-side"><span class="metric-label">Suggested next diagnostic</span><strong>'+escapeHtml((toArray(report?.recommendedNextDiagnostics??inv.recommendedNextDiagnostics)[0])??'No recommendation recorded')+'</strong><p>Review the proposed diagnostic before taking action.</p></div></div>'+evidenceNote();
}
function parseContent(content) { try { return JSON.parse(content); } catch { return content; } }
function renderInvestigation() {
  const inv=selectedInvestigation(), report=selectedReport();
  $('investigationStatusBadge').outerHTML='<span id="investigationStatusBadge" class="badge '+statusTone(inv?.status)+'">'+escapeHtml(inv?.status??'No investigation loaded')+'</span>';
  if (!inv) { $('investigationDetail').innerHTML=emptyState('No report loaded',recordedMode?'Reload the recorded data to try again.':state.running?'Waiting for the API to return.':'Run an investigation for the selected incident.'); return; }
  const steps=toArray(inv.steps), promptStep=steps.find(s=>s.stepType==='prompt'), finalStep=steps.find(s=>s.stepType==='final');
  const diagnostics=toArray(report?.recommendedNextDiagnostics??inv.recommendedNextDiagnostics);
  const cited=toArray(report?.evidence??inv.evidence);
  $('investigationDetail').innerHTML='<div class="report-layout"><div class="report-body">'+
    '<div class="report-item"><h3>Probable root cause</h3><p class="root-cause">'+escapeHtml(report?.probableRootCause??inv.probableRootCause??'No cause recorded.')+'</p></div>'+
    '<div class="report-item"><h3>Model-reported summary</h3><p>'+escapeHtml(report?.summary??inv.summary??'No summary recorded.')+'</p></div>'+
    '<div class="report-item"><h3>Suggested next diagnostics</h3>'+(diagnostics.length?'<ol class="diagnostics">'+diagnostics.map(d=>'<li>'+escapeHtml(d)+'</li>').join('')+'</ol>':'<p class="quiet">No recommendations recorded.</p>')+'<p class="quiet diagnostic-disclaimer">These are suggestions, not executed remediation.</p></div>'+
    '<div class="inline-links"><a href="#evidence" data-go="evidence">Inspect '+cited.length+' report citation'+(cited.length===1?'':'s')+' and tool outputs →</a><a href="#timeline" data-go="timeline">Review execution →</a></div></div>'+
    '<aside class="report-aside"><h3>Model estimate</h3><p class="estimate">'+escapeHtml(percent(inv.confidence))+'</p><p class="quiet">Self-reported; not calibrated or independently verified.</p><dl>'+[
      ['Provider',inv.provider],['Model',inv.model],['Started',formatDate(inv.startedAt)],['Completed',formatDate(inv.completedAt)],['Duration',formatMs(inv.latencyMs)],['Prompt version',inv.promptVersion]
    ].map(([label,value])=>'<dt>'+escapeHtml(label)+'</dt><dd>'+escapeHtml(value??'—')+'</dd>').join('')+'</dl></aside></div>'+evidenceNote()+
    '<details class="technical-context"><summary><span>Technical context</span><span class="summary-note">'+(recordedMode?'Recorded JSON; raw prompt omitted':'Prompt and recorded JSON')+'</span></summary><div class="details-body">'+(finalStep?'<h3>Recorded result</h3>'+monoJson(parseContent(finalStep.content)):'')+(promptStep?'<h3>Recorded prompt</h3><pre tabindex="0">'+escapeHtml(promptStep.content)+'</pre>':'')+(!(finalStep||promptStep)?'<p>No technical steps recorded.</p>':'')+'</div></details>';
}
function renderTimeline() {
  const inv=selectedInvestigation(), calls=toArray(inv?.toolCalls), finalStep=toArray(inv?.steps).find(s=>s.stepType==='final');
  const items=calls.map(call=>({title:toolLabels[call.toolName]??call.toolName,sub:call.toolName,status:call.status,duration:formatMs(call.latencyMs),createdAt:call.createdAt}));
  if (finalStep) items.push({title:recordedMode?'Model output (recorded)':'Model output',sub:inv.provider+' / '+inv.model,status:inv.status,duration:'—',createdAt:finalStep.createdAt});
  if (inv?.completedAt || inv?.status==='completed') items.push({title:'Final report',sub:'Persisted result',status:inv.status,duration:'—',createdAt:inv.completedAt});
  $('timelineList').innerHTML=items.length?'<div class="timeline-item timeline-head"><span>#</span><span>Step</span><span>Recorded at</span><span>Tool duration</span><span>Status</span></div>'+items.map((item,i)=>'<div class="timeline-item"><div class="timeline-index">'+String(i+1).padStart(2,'0')+'</div><div><p class="timeline-title">'+escapeHtml(item.title)+'</p><div class="timeline-meta">'+escapeHtml(item.sub??'')+'</div></div><div class="timeline-meta timeline-time">'+escapeHtml(formatDate(item.createdAt))+'</div><div class="timeline-meta timeline-duration">'+escapeHtml(item.duration)+'</div>'+statusPill(item.status)+'</div>').join(''):emptyState('No timeline loaded','Recorded steps appear after an investigation.');
}
const columns = {
  query_logs:['timestamp','level','message','attributes'],
  query_metrics:['metricName','unit','min','max','avg','samples'],
  get_deployments:['version','commitSha','status','deployedAt','deployedBy','metadata'],
  search_runbooks:['title','slug','score','content','chunkId'],
};
const columnLabels={metricName:'Metric',commitSha:'Commit',deployedAt:'Deployed',deployedBy:'By',chunkId:'Chunk',avg:'Average'};
function toolTable(call) {
  const raw=call.output;
  const rows=Array.isArray(raw)?raw:toArray(raw?.rows??raw?.items);
  if (!rows.length || !rows.every(r=>r && typeof r==='object' && !Array.isArray(r))) return '<p class="quiet">No tabular rows available. See raw output below.</p>';
  const known=columns[call.toolName]??[];
  const actual=[...new Set(rows.flatMap(r=>Object.keys(r)))];
  const selected=known.filter(k=>actual.includes(k));
  if (!selected.length) selected.push(...actual.slice(0,8));
  return '<div class="table-wrap" role="region" tabindex="0" aria-label="'+escapeHtml(toolLabels[call.toolName]??call.toolName)+' output table"><table><thead><tr>'+selected.map(k=>'<th scope="col">'+escapeHtml(columnLabels[k]??titleCase(k))+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+selected.map(k=>'<td>'+escapeHtml(k==='timestamp'||k==='deployedAt'?formatDate(r[k]):valueText(r[k]))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function renderEvidence() {
  const inv=selectedInvestigation(),report=selectedReport();
  if(!inv){$('evidencePanel').innerHTML=emptyState('No evidence loaded','Evidence appears after an investigation completes.');return;}
  const evidence=toArray(report?.evidence??inv.evidence), runbooks=toArray(report?.citedRunbooks??inv.citedRunbooks), calls=toArray(inv.toolCalls);
  const row=(title, note, body, tool)=>'<details'+(tool?' data-tool="'+escapeHtml(tool)+'"':'')+'><summary><span>'+escapeHtml(title)+'</span><span class="summary-note">'+escapeHtml(note)+'</span></summary><div class="details-body">'+body+'</div></details>';
  $('evidencePanel').innerHTML=evidenceNote()+'<h3>Original tool outputs ('+calls.length+')</h3>'+(calls.map(call=>row(toolLabels[call.toolName]??call.toolName,call.status+' · '+formatMs(call.latencyMs),toolTable(call)+'<details><summary>Raw output (JSON)</summary><div class="details-body">'+monoJson(call.output)+'</div></details>',call.toolName)).join('')||'<p class="quiet">No tool outputs recorded.</p>')+
    '<h3>Report citations ('+evidence.length+')</h3>'+(evidence.map(e=>row(titleCase(e.source)+': '+String(e.detail??'').slice(0,120)+(String(e.detail??'').length>120?'…':''),'Model citation','<p>'+escapeHtml(e.detail)+'</p>'+monoJson(e))).join('')||'<p class="quiet">No report citations recorded.</p>')+
    '<h3>Runbook citations ('+runbooks.length+')</h3>'+(runbooks.map(rb=>row(rb.title,rb.slug,'<p>'+escapeHtml(rb.quote)+'</p>'+monoJson(rb))).join('')||'<p class="quiet">No runbook citations recorded.</p>');
}
function renderLangfuse() {
  const inv=selectedInvestigation();
  if (!inv) { $('langfusePanel').innerHTML=emptyState('No trace loaded','Trace IDs are recorded when the optional integration is active.');return; }
  const traceId=inv.langfuseTraceId; let href=null;
  if (traceId&&!recordedMode) { try { const url=new URL(config.langfuseBaseUrl); if (['http:','https:'].includes(url.protocol)) href=url.toString().replace(/\/$/,'')+'/project/opspilot-dev/traces/'+encodeURIComponent(traceId); } catch {} }
  $('langfusePanel').innerHTML='<dl class="trace-list">'+[
    ['Trace ID', traceId??'Disabled / unavailable'],['Workflow duration',formatMs(inv.latencyMs)],['Recorded tool calls',String(toArray(inv.toolCalls).length)],['Provider',inv.provider],['Model',inv.model],['Prompt version',inv.promptVersion]
  ].map(([label,value])=>'<dt>'+escapeHtml(label)+'</dt><dd>'+escapeHtml(value??'—')+'</dd>').join('')+'</dl>'+(href?'<a class="button primary" href="'+escapeHtml(href)+'" target="_blank" rel="noreferrer">Open in Langfuse</a>':'<button class="button ghost" disabled>'+(recordedMode?'No trace recorded':'Trace unavailable')+'</button>');
}
function currentRoute() { const path=location.hash.slice(1);return routes.has(path)?path:'overview'; }
function renderNavigation() {
  const current=currentRoute();
  document.querySelectorAll('[data-route]').forEach(link=>{const active=link.getAttribute('data-route')===current;if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});
  document.querySelectorAll('[data-section]').forEach(el=>{const key=el.getAttribute('data-section');el.hidden=key!==current&&!(current==='overview'&&key==='incidents');});
  animatePlotOnce();
}
function renderAll() { renderStatus();renderContext();renderOverview();renderIncidentRows();renderInvestigation();renderTimeline();renderEvidence();renderLangfuse();renderNavigation(); }
$('refreshButton').addEventListener('click',loadDashboard);
$('runInvestigationButton')?.addEventListener('click',runInvestigation);
$('searchInput').addEventListener('input',e=>{state.search=e.target.value;renderIncidentRows();});
$('severityFilter').addEventListener('change',e=>{state.severity=e.target.value;renderIncidentRows();});
document.addEventListener('click',e=>{const target=e.target.closest('[data-route], [data-go]');if(!target||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;const route=target.getAttribute('data-route')??target.getAttribute('data-go');if(routes.has(route)){e.preventDefault();const changed=currentRoute()!==route;updateUrl(route);if(changed&&e.detail>0)animateElement($(route),[{opacity:.9},{opacity:1}],{duration:140});const behavior=e.detail>0&&!reducedMotion.matches?'smooth':'instant';if(target.hasAttribute('data-scroll')) {const panel=$(route);if(panel){const heading=panel.querySelector('h2');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}if(target.hasAttribute('data-source-logs')){const logs=panel.querySelector('[data-tool="query_logs"]');if(logs){logs.open=true;logs.querySelector('summary')?.focus({preventScroll:true});logs.scrollIntoView({block:'start',behavior});return;}}panel.scrollIntoView({block:'start',behavior});}}}});
window.addEventListener('hashchange',renderNavigation);
window.addEventListener('popstate',()=>{renderNavigation();const linked=new URLSearchParams(location.search).get('investigationId');if(!recordedMode&&linked&&linked!==selectedInvestigation()?.id)loadDashboard();});
renderNavigation();loadDashboard();
`;
