// Verify both exported entry points, evidence and content-addressed assets over HTTP.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { createServer } from "node:http";
import { join, resolve } from "node:path";

const output = process.argv[2];
if (!output)
  throw new Error("usage: node scripts/demo/check-recorded-product.mjs <export-directory>");
const dir = resolve(output);
const base = "/OpsPilot/";
const productFiles = await readdir(join(dir, "product"));
assert.equal(productFiles.length, 4);
const cssName = productFiles.find((name) => /^product\.[a-f0-9]{12}\.css$/.test(name));
const jsName = productFiles.find((name) => /^evidence\.[a-f0-9]{12}\.js$/.test(name));
const markName = productFiles.find((name) => /^brand\.[a-f0-9]{12}\.svg$/.test(name));
assert.ok(cssName && jsName && markName);
const files = new Map([
  ["", ["index.html", "text/html"]],
  ["product/", ["product/index.html", "text/html"]],
  [`product/${cssName}`, [`product/${cssName}`, "text/css"]],
  [`product/${jsName}`, [`product/${jsName}`, "text/javascript"]],
  [`product/${markName}`, [`product/${markName}`, "image/svg+xml"]],
  [
    "assets/fonts/barlow-condensed-600.woff2",
    ["assets/fonts/barlow-condensed-600.woff2", "font/woff2"],
  ],
  [
    "assets/fonts/barlow-condensed-700.woff2",
    ["assets/fonts/barlow-condensed-700.woff2", "font/woff2"],
  ],
  [
    "assets/fonts/instrument-sans-400.woff2",
    ["assets/fonts/instrument-sans-400.woff2", "font/woff2"],
  ],
  ["investigation.json", ["investigation.json", "application/json"]],
]);
const serve = createServer(async (req, res) => {
  const path = req.url ?? "";
  const file = path.startsWith(base) ? files.get(path.slice(base.length)) : undefined;
  if (!file || req.method !== "GET") return res.writeHead(404).end();
  try {
    const bytes = await readFile(join(dir, file[0]));
    res.writeHead(200, { "content-type": file[1] }).end(bytes);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((ok, reject) => {
  serve.once("error", reject);
  serve.listen(0, "127.0.0.1", ok);
});
const root = new URL(base, `http://127.0.0.1:${serve.address().port}`);
const product = new URL("product/", root);
const get = async (url) => {
  const response = await fetch(url);
  assert.equal(response.status, 200, url.href);
  return response;
};
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
try {
  const html = await (await get(product)).text();
  const normalized = html.replace(/\s+/g, " ");
  assert.match(html, /Software breaks\./);
  assert.match(normalized, /An update slows an online store’s recommendations/);
  assert.match(normalized, /with evidence engineers can verify before acting/);
  assert.match(normalized, /Try a sample investigation/);
  assert.match(normalized, /Open-source prototype/);
  assert.match(normalized, /recorded example with fictional data; no signup or live AI/);
  assert.match(html, /no live inference/);
  assert.equal(new URL("../", product).href, root.href);
  assert.match(html, /class="button primary" href="\.\.\/"/);
  assert.match(html, /https:\/\/github\.com\/SyedTashfin\/OpsPilot#quick-start/);
  assert.match(
    html,
    /https:\/\/syedtashfin\.com\/case-studies\/opspilot-local-first-ai-operations-copilot/,
  );
  assert.ok(html.includes(`href="./${cssName}"`));
  assert.ok(html.includes(`src="./${jsName}"`));
  assert.ok(html.includes(`href="./${markName}"`));
  assert.ok(html.includes(`src="./${markName}"`));
  assert.equal([...html.matchAll(/<img\b/g)].length, 1);
  assert.equal([...html.matchAll(/<script\b/g)].length, 1);
  assert.match(html, /script-src 'self'/);
  assert.doesNotMatch(html, /href="\.\/product\.css"|__PRODUCT_[A-Z]+__|<picture\b|latency-chart/i);
  const css = Buffer.from(await (await get(new URL(cssName, product))).arrayBuffer());
  const js = Buffer.from(await (await get(new URL(jsName, product))).arrayBuffer());
  assert.equal(cssName, `product.${sha(css).slice(0, 12)}.css`);
  assert.equal(jsName, `evidence.${sha(js).slice(0, 12)}.js`);
  const mark = Buffer.from(await (await get(new URL(markName, product))).arrayBuffer());
  assert.equal(markName, `brand.${sha(mark).slice(0, 12)}.svg`);
  assert.doesNotMatch(mark.toString("utf8"), /<script\b|<image\b|<foreignObject\b|\bhref=/i);
  assert.doesNotMatch(js.toString("utf8"), /\bfetch\s*\(|XMLHttpRequest|new WebSocket/);
  for (const match of css.toString("utf8").matchAll(/url\("([^"]+)"\)/g)) {
    const font = await get(new URL(match[1], product));
    assert.equal(font.headers.get("content-type"), "font/woff2");
    assert.equal(Buffer.from(await font.arrayBuffer()).toString("ascii", 0, 4), "wOF2");
  }
  assert.equal([...html.matchAll(/data-wire-layer/g)].length, 1);
  assert.equal([...html.matchAll(/data-schematic/g)].length, 1);
  assert.match(html, /Follow the evidence\./);
  assert.match(html, /id="evidence-reviewer"/);
  assert.match(normalized, /Check the report, not just the story\./);
  assert.match(normalized, /Citation checks do not prove causation\./);
  assert.ok(
    html.includes(
      'href="https://github.com/SyedTashfin/OpsPilot/blob/main/docs/evidence-reviewer.md"',
    ),
  );
  for (const k of ["logs", "metrics", "deployments", "runbooks"]) {
    assert.ok(html.includes(`data-feed="${k}"`));
    assert.ok(html.includes(`aria-controls="example-${k}"`));
    assert.ok(html.includes(`data-example="${k}"`));
  }
  assert.equal([...html.matchAll(/data-feed=/g)].length, 4);
  assert.equal([...html.matchAll(/data-example=/g)].length, 4);
  const fixture = await (await get(new URL("investigation.json", root))).json();
  const logs = fixture.toolCalls.find((c) => c.toolName === "query_logs").output;
  const metric = fixture.toolCalls.find((c) => c.toolName === "query_metrics").output;
  const deployment = fixture.toolCalls.find((c) => c.toolName === "get_deployments").output;
  const runbooks = fixture.toolCalls.find((c) => c.toolName === "search_runbooks").output;
  const high = logs.find((e) => e.attributes.latencyMs > 1000);
  const p95 = metric.find((r) => r.metricName === "p95_latency_ms");
  assert.ok(
    normalized.includes(
      `${p95.min.toLocaleString("en-US")}–${p95.max.toLocaleString("en-US")} ms is a range, not a trend.`,
    ),
  );
  assert.ok(normalized.includes(`${logs.length} events`));
  assert.ok(normalized.includes(`${metric.length} summaries`));
  assert.ok(normalized.includes(`${deployment.length} release`));
  assert.ok(normalized.includes(`${runbooks.length} chunks`));
  assert.ok(normalized.includes(`${high.attributes.latencyMs.toLocaleString("en-US")} ms`));
  assert.ok(normalized.includes(high.timestamp.slice(11, 19) + " UTC"));
  assert.ok(normalized.includes(`retry count ${high.attributes.retryCount}`));
  assert.ok(
    normalized.includes(`${p95.min.toLocaleString("en-US")}–${p95.max.toLocaleString("en-US")} ms`),
  );
  assert.ok(normalized.includes("not an ordered time series"));
  assert.ok(normalized.includes(deployment[0].version));
  assert.ok(normalized.includes(deployment[0].deployedAt.slice(11, 16) + " UTC"));
  assert.ok(normalized.includes(deployment[0].metadata.change));
  assert.ok(normalized.includes(runbooks[0].title));
  assert.ok(normalized.includes("Human checks evidence"));
  assert.ok(normalized.includes("illustrative flow, no live inference"));
  assert.equal(new Set(fixture.toolCalls.map((t) => t.toolName)).size, 4);
  assert.equal(fixture.provenance.recordedDateUtc, "2026-12-23");
  assert.equal((fixture.provenance.workflowDurationMs / 1000).toFixed(2), "19.82");
  assert.match(html, /<strong>4<\/strong><span>Evidence sources<\/span>/);
  assert.match(html, /<strong>1<\/strong><span>Local AI analysis<\/span>/);
  assert.match(html, /<strong>19\.82 s<\/strong><span>Recorded investigation time<\/span>/);
  assert.equal((await fetch(new URL("product.css", product))).status, 404);
  const rootHtml = await (await get(root)).text();
  assert.match(rootHtml, /Incident investigation/i);
  assert.doesNotMatch(rootHtml, /Software breaks\./);
  const bytes = Buffer.from(await (await get(new URL("investigation.json", root))).arrayBuffer());
  assert.equal(sha(bytes), "8eed76c9cf6f33aafe3083cae2dc471a8287f4f7c6cb50602f5b7bc3ab4a142d");
  console.log(
    "Nested /OpsPilot/product/ entry, content-addressed CSS/JS, source evidence, local fonts and original /OpsPilot/ app verified.",
  );
} finally {
  serve.close();
}
