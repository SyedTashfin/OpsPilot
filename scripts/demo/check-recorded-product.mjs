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
  ["product/notebook.png", ["product/notebook.png", "image/png"]],
  ["product/notebook-mobile.png", ["product/notebook-mobile.png", "image/png"]],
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
  assert.match(html, /src="\.\/notebook\.png"/);
  assert.match(html, /srcset="\.\/notebook-mobile\.png"/);
  const css = await (await get(new URL("product.css", product))).text();
  for (const match of css.matchAll(/url\("([^"]+)"\)/g)) {
    const font = await get(new URL(match[1], product));
    assert.equal(font.headers.get("content-type"), "font/woff2");
    assert.equal(Buffer.from(await font.arrayBuffer()).toString("ascii", 0, 4), "wOF2");
  }
  const screenshot = Buffer.from(await (await get(new URL("notebook.png", product))).arrayBuffer());
  assert.equal(screenshot.readUInt32BE(16), 1440);
  assert.equal(screenshot.readUInt32BE(20), 1050);
  const mobile = Buffer.from(
    await (await get(new URL("notebook-mobile.png", product))).arrayBuffer(),
  );
  assert.equal(mobile.readUInt32BE(16), 390);
  assert.equal(mobile.readUInt32BE(20), 844);
  const fixture = await (await get(new URL("investigation.json", root))).json();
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
    "Nested /OpsPilot/product/ entry, actual font/screenshot assets, recorded proof, source links and original /OpsPilot/ app verified.",
  );
} finally {
  serve.close();
}
