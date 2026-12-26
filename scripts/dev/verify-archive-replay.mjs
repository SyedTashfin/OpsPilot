// Optional browser regression for the historical HTML viewer. The captured
// dataset is never changed on disk; the second variant uses inert test text.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const source = await readFile(
  new URL("../../docs/assets/demo/opspilot-recorded-replay.html", import.meta.url),
  "utf8",
);
const startTag = '<script type="application/json" id="dataset">';
const start = source.indexOf(startTag) + startTag.length;
const end = source.indexOf("</script>", start);
assert.ok(start >= startTag.length && end > start);
const actual = JSON.parse(source.slice(start, end));
const marker = '<b id="unexpected-replay-markup">42</b>';
const mutated = { ...actual, timing: { ...actual.timing, promptChars: marker } };
const inertFixture =
  source.slice(0, start) + JSON.stringify(mutated).replaceAll("<", "\\u003c") + source.slice(end);

const browser = await chromium.launch();
try {
  for (const [html, fixture] of [
    [source, actual],
    [inertFixture, mutated],
  ]) {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route("**/*", (route) => route.abort());
    await page.setContent(html);
    // One Next step per recorded tool, then the model step.
    for (let i = 0; i <= fixture.tools.length; i++) await page.locator("#step").click();
    assert.equal(await page.locator("#detail h3").textContent(), "One bounded model call");
    assert.equal(
      await page.locator("[data-replay-prompt]").textContent(),
      `${fixture.tools.length} evidence queries · ${fixture.timing.promptChars} characters`,
    );
    assert.equal(await page.locator("#unexpected-replay-markup").count(), 0);
    await page.locator("#step").click();
    assert.equal(await page.locator("#detail h3").textContent(), fixture.report.probableRootCause);
    await page.locator("#reset").click();
    assert.match(await page.locator("#detail").textContent(), /step through the workflow/);
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log(
    "Historical replay and inert markup control passed; model step preserves text without DOM reinterpretation.",
  );
} finally {
  await browser.close();
}
