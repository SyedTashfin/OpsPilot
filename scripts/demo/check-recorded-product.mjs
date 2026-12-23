// Verify the export's two distinct entry points over HTTP at the GitHub Pages base path.
// This check uses only Node standard libraries. It never contacts external services.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { join, resolve } from "node:path";

const output = process.argv[2];
if (!output)
  throw new Error("usage: node scripts/demo/check-recorded-product.mjs <export-directory>");
const dir = resolve(output);
const base = "/OpsPilot/";
const files = new Map([
  ["", ["index.html", "text/html"]],
  ["product/", ["product/index.html", "text/html"]],
  ["product/product.css", ["product/product.css", "text/css"]],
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
await new Promise((resolveListen, reject) => {
  serve.once("error", reject);
  serve.listen(0, "127.0.0.1", resolveListen);
});
const root = new URL(base, `http://127.0.0.1:${serve.address().port}`);
const product = new URL("product/", root);
const get = async (url) => {
  const response = await fetch(url);
  assert.equal(response.status, 200, url.href);
  return response;
};
try {
  const html = await (await get(product)).text();
  assert.match(html, /When a service slows,/);
  assert.match(html, /Open-source, local-first prototype/);
  assert.match(html, /recorded synthetic incident/);
  assert.match(html, /no live inference/);
  assert.doesNotMatch(html, /<script\b/i);
  assert.equal(new URL("../", product).href, root.href);
  assert.match(html, /class="button primary" href="\.\.\/"/);
  assert.match(html, /https:\/\/github\.com\/SyedTashfin\/OpsPilot#quick-start/);
  assert.match(
    html,
    /https:\/\/syedtashfin\.com\/case-studies\/opspilot-local-first-ai-operations-copilot/,
  );
  assert.match(html, /href="\.\/product\.css"/);
  assert.doesNotMatch(html, /<img\b|<picture\b|notebook[^" ]*\.png/i);
  assert.doesNotMatch(html, /<!-- (?:RECORDED_LATENCY|FIRST_HIGH_)/);
  assert.match(html, /What changed after the release\?/);
  assert.match(html, /individual logged latencies, not a p95\s+series/);
  assert.match(html, /timing alone does not establish cause/);
  const css = await (await get(new URL("product.css", product))).text();
  for (const match of css.matchAll(/url\("([^"]+)"\)/g)) {
    const font = await get(new URL(match[1], product));
    assert.equal(font.headers.get("content-type"), "font/woff2");
    assert.equal(Buffer.from(await font.arrayBuffer()).toString("ascii", 0, 4), "wOF2");
  }
  // Product export is vector-only; previous approved screenshots remain in Git.
  for (const name of ["notebook.png", "notebook-mobile.png"]) {
    await assert.rejects(readFile(join(dir, "product", name)), { code: "ENOENT" });
  }
  const fixture = await (await get(new URL("investigation.json", root))).json();
  const observations = fixture.toolCalls.find((call) => call.toolName === "query_logs").output;
  const deployedAt = fixture.toolCalls.find((call) => call.toolName === "get_deployments").output[0]
    .deployedAt;
  const start = Date.parse(deployedAt);
  const last = Math.max(...observations.map((sample) => Date.parse(sample.timestamp)));
  const maxY =
    Math.ceil(Math.max(...observations.map((sample) => sample.attributes.latencyMs)) / 1000) * 1000;
  const expectedGeometry = {
    wide: { left: 50, right: 620, top: 26, bottom: 214 },
    compact: { left: 37, right: 269, top: 23, bottom: 164 },
  };
  const charts = [
    ...html.matchAll(/<svg class="latency-chart latency-chart--(wide|compact)"[^>]*>.*?<\/svg>/gs),
  ];
  assert.equal(charts.length, 2);
  assert.equal(new Set(charts.map((chart) => chart[1])).size, 2);
  const parseAttributes = (element) =>
    Object.fromEntries(
      [...element.matchAll(/([\w-]+)="([^"]*)"/g)].map((attribute) => [attribute[1], attribute[2]]),
    );
  for (const [, variant] of charts) {
    const chart = charts.find((match) => match[1] === variant)[0];
    const geometry = expectedGeometry[variant];
    const circles = [...chart.matchAll(/<circle class="chart-observation"[^>]*>/g)].map((element) =>
      parseAttributes(element[0]),
    );
    assert.equal(circles.length, 12);
    assert.equal(new Set(circles.map((point) => point["data-timestamp"])).size, 12);
    for (const actual of circles) {
      const sample = observations.find((row) => row.timestamp === actual["data-timestamp"]);
      assert.ok(sample);
      const value = sample.attributes.latencyMs;
      assert.equal(Number(actual["data-latency-ms"]), value);
      assert.ok(
        Math.abs(
          Number(actual.cx) -
            (geometry.left +
              ((Date.parse(sample.timestamp) - start) / (last - start)) *
                (geometry.right - geometry.left)),
        ) < 0.001,
      );
      assert.ok(
        Math.abs(
          Number(actual.cy) - (geometry.bottom - (value / maxY) * (geometry.bottom - geometry.top)),
        ) < 0.001,
      );
    }
    const marker = parseAttributes(chart.match(/<line class="chart-deployment"[^>]*>/)[0]);
    assert.equal(marker["data-deployed-at"], deployedAt);
    assert.equal(Number(marker.x1), geometry.left);
    assert.equal(Number(marker.x2), geometry.left);
    assert.equal(Number(marker.y1), geometry.top);
    assert.equal(Number(marker.y2), geometry.bottom);
    assert.doesNotMatch(chart, /<polyline|<path/); // no interpolated time series
    assert.match(chart, /individual samples, not a p95 series or proof of cause/);
  }
  const firstHigh = observations.find((sample) => sample.attributes.latencyMs > 1000);
  assert.ok(
    html.includes(`<strong>${firstHigh.attributes.latencyMs.toLocaleString("en-US")}</strong>`),
  );
  assert.ok(
    html
      .replace(/\s+/g, " ")
      .includes(`${firstHigh.timestamp.slice(11, 19)} UTC · individual logged request`),
  );
  assert.equal(new Set(fixture.toolCalls.map((tool) => tool.toolName)).size, 4);
  assert.equal(fixture.provenance.recordedDateUtc, "2026-12-23");
  assert.equal((fixture.provenance.workflowDurationMs / 1000).toFixed(2), "19.82");
  assert.match(html, /<strong>4<\/strong><span>Evidence sources<\/span>/);
  assert.match(html, /<strong>1<\/strong><span>Local model generation<\/span>/);
  assert.match(html, /<strong>19\.82 s<\/strong><span>Recorded workflow duration<\/span>/);
  const rootHtml = await (await get(root)).text();
  assert.match(rootHtml, /Incident investigation/i);
  assert.doesNotMatch(rootHtml, /When a service slows,/);
  const recordedBytes = Buffer.from(
    await (await get(new URL("investigation.json", root))).arrayBuffer(),
  );
  assert.equal(
    createHash("sha256").update(recordedBytes).digest("hex"),
    "8eed76c9cf6f33aafe3083cae2dc471a8287f4f7c6cb50602f5b7bc3ab4a142d",
  );
  console.log(
    "Nested /OpsPilot/product/ entry, local fonts, exact vector point coordinates, deployment marker, recorded proof, source links and original /OpsPilot/ app verified.",
  );
} finally {
  serve.close();
}
