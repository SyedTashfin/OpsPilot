// Exercise the actual exported static app over HTTP at two nested base paths.
// Install Playwright separately or set PLAYWRIGHT_MODULE_PATH; no external API,
// database, model, UI fixture mocks, or hosted services are used.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const output = process.argv[2];
if (!output)
  throw new Error("usage: node scripts/dev/verify-recorded-dashboard.mjs <export-directory>");
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const dir = resolve(output);
const fixtureBytes = await readFile(join(dir, "investigation.json"));
const fixture = JSON.parse(fixtureBytes);
const sourceHash = "8eed76c9cf6f33aafe3083cae2dc471a8287f4f7c6cb50602f5b7bc3ab4a142d";
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
assert.equal(sha(fixtureBytes), sourceHash);
const mounts = ["/OpsPilot/", "/demos/opspilot/"];
const files = new Map([
  ["", "text/html; charset=utf-8"],
  ["index.html", "text/html; charset=utf-8"],
  ["assets/styles.css", "text/css; charset=utf-8"],
  ["assets/app.js", "text/javascript; charset=utf-8"],
  ["investigation.json", "application/json; charset=utf-8"],
  ["assets/fonts/barlow-condensed-500.woff2", "font/woff2"],
  ["assets/fonts/barlow-condensed-600.woff2", "font/woff2"],
  ["assets/fonts/barlow-condensed-700.woff2", "font/woff2"],
  ["assets/fonts/instrument-sans-400.woff2", "font/woff2"],
]);
const served = [];
const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  const prefix = mounts.find((mount) => url.pathname.startsWith(mount));
  const rel = prefix ? url.pathname.slice(prefix.length) : null;
  served.push([req.method, url.pathname]);
  if (!prefix || !files.has(rel) || req.method !== "GET") {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { "content-type": files.get(rel) });
  res.end(await readFile(join(dir, rel || "index.html")));
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
let browser;
try {
  browser = await chromium.launch();
  for (const mount of mounts) {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      acceptDownloads: true,
      reducedMotion: process.env.MOTION === "normal" ? "no-preference" : "reduce",
    });
    await page.addInitScript(() => {
      const animate = Element.prototype.animate;
      window.__motionCalls = [];
      Element.prototype.animate = function (frames, options) {
        window.__motionCalls.push({ tag: this.tagName, id: this.id, frames, options });
        return animate.call(this, frames, options);
      };
    });
    const failures = [],
      errors = [],
      requests = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    await page.route("**/*", async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      requests.push([request.method(), url.origin, url.pathname]);
      if (
        request.method() !== "GET" ||
        url.origin !== origin ||
        !url.pathname.startsWith(mount) ||
        !files.has(url.pathname.slice(mount.length))
      ) {
        failures.push(request.url());
        return route.abort();
      }
      return route.continue();
    });
    await page.goto(origin + mount);
    await page
      .locator("#overviewResult")
      .getByText(fixture.report.probableRootCause, { exact: true })
      .waitFor();
    assert.equal(await page.locator("#runInvestigationButton").count(), 0);
    assert.match(
      await page.getByRole("link", { name: "Run locally" }).getAttribute("href"),
      /^https:\/\/github\.com\/SyedTashfin\/OpsPilot#quick-start$/,
    );
    await page.getByText("Recorded demo · synthetic data", { exact: true }).waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.ok(
      await page.evaluate(
        () =>
          document.fonts.check('700 50px "Barlow Condensed"') &&
          document.fonts.check('400 15px "Instrument Sans"'),
      ),
    );
    await page.getByText("Sampled log latencies", { exact: true }).waitFor();
    assert.equal(await page.locator("#observedMetric circle").count(), 12);
    const normal = process.env.MOTION === "normal";
    const opening = await page.evaluate(() => window.__motionCalls);
    const pointAnimations = opening.filter((x) => x.tag === "circle");
    assert.equal(pointAnimations.length, normal ? 12 : 0);
    if (normal) {
      assert.ok(
        pointAnimations.every(
          (x, i) =>
            x.options.duration === 220 && x.options.delay === i * 28 && x.frames[0].opacity >= 0.68,
        ),
      );
      assert.ok(pointAnimations.at(-1).options.delay + 220 < 650);
    }

    assert.match(await page.locator("#observedMetric").textContent(), /420–2130 ms/);
    const samples = fixture.toolCalls.find((call) => call.toolName === "query_logs").output;
    for (const [index, sample] of samples.entries()) {
      const point = page.locator("#observedMetric circle").nth(index);
      assert.match(
        await point.locator("title").textContent(),
        new RegExp(
          sample.timestamp.slice(11, 19) + " UTC · " + sample.attributes.latencyMs + " ms",
        ),
      );
      const sx = Date.parse(
        fixture.toolCalls.find((call) => call.toolName === "get_deployments").output[0].deployedAt,
      );
      const ex = Date.parse(samples.at(-1).timestamp);
      assert.ok(
        Math.abs(
          Number(await point.getAttribute("cx")) -
            (42 + ((Date.parse(sample.timestamp) - sx) / (ex - sx)) * 382),
        ) < 0.0001,
      );
    }
    await page.getByRole("link", { name: "Source logs" }).click();
    assert.equal(new URL(page.url()).hash, "#evidence");
    const logs = page.locator('#evidencePanel [data-tool="query_logs"]');
    assert.ok(await logs.evaluate((el) => el.open));
    assert.equal(await logs.locator("tbody tr").count(), samples.length);
    await logs.locator("summary").first().click();
    await page.getByRole("link", { name: "Overview", exact: true }).click();

    await page.locator(".session-details > summary").click();
    assert.match(await page.locator("#systemStatus").textContent(), /Read-only/);
    assert.match(await page.locator("#systemStatus").textContent(), /Live inferenceOff/);
    assert.ok(
      (await page.locator("#overviewResult").textContent()).includes(
        fixture.validationNotes.modelClaimCaveat,
      ),
    );
    assert.equal(await page.locator("#incidentRows tr[data-incident-id]").count(), 1);
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("link", { name: "Download the recorded data" }).click();
    const download = await downloadPromise;
    const downloaded = await download.path();
    assert.equal(sha(await readFile(downloaded)), sourceHash);
    const nav = async (label) => page.getByRole("link", { name: label, exact: true }).click();
    await page.locator("#inspectEvidenceLink").click();
    assert.equal(new URL(page.url()).hash, "#evidence");
    assert.ok(await page.locator("#evidence").isVisible());
    assert.ok(
      await page
        .locator("#evidence .section-header h2")
        .evaluate((el) => document.activeElement === el),
    );
    await nav("Overview");
    await nav("Incidents");
    await page.locator("#searchInput").fill("nonexistent");
    assert.equal(await page.locator("#incidentRows tr[data-incident-id]").count(), 0);
    await page.locator("#searchInput").fill(fixture.incident.serviceName);
    assert.equal(await page.locator("#incidentRows tr[data-incident-id]").count(), 1);
    await page.locator("#severityFilter").selectOption("sev1");
    assert.equal(await page.locator("#incidentRows tr[data-incident-id]").count(), 0);
    await page.locator("#severityFilter").selectOption("sev2");
    assert.equal(await page.locator("#incidentRows tr[data-incident-id]").count(), 1);
    await nav("Investigation");
    assert.ok(
      (await page.locator("#investigationDetail").textContent()).includes(
        fixture.report.recommendedNextDiagnostics[0],
      ),
    );
    assert.match(await page.locator("#investigationDetail").textContent(), /not calibrated/);
    await page.getByText("Technical context", { exact: true }).click();
    await page.getByText("Recorded JSON; raw prompt omitted", { exact: true }).waitFor();
    await nav("Timeline");
    assert.equal(await page.locator("#timelineList .timeline-item:not(.timeline-head)").count(), 6);
    assert.match(await page.locator("#timelineList").textContent(), /Model output \(recorded\)/);
    await nav("Evidence");
    for (const tool of ["Query logs", "Query metrics", "Get deployments", "Search runbooks"]) {
      const details = page.locator("#evidencePanel > details").filter({
        has: page.locator("summary > span:first-child", { hasText: new RegExp(`^${tool}$`) }),
      });
      await details.locator("summary").first().click();
      assert.ok(await details.locator("table").count(), `${tool} table must display`);
      assert.ok(!(await details.textContent()).includes("[object Object]"));
      await details.getByText("Raw output (JSON)", { exact: true }).click();
      assert.ok(await details.locator("pre").isVisible());
      await details.locator("summary").first().click();
    }
    await nav("Trace");
    assert.ok(await page.getByRole("button", { name: "No trace recorded" }).isDisabled());
    await page.getByRole("button", { name: "Reload record" }).click();
    await page.getByRole("button", { name: "Reload record" }).waitFor();
    assert.ok(await page.getByRole("button", { name: "Reload record" }).isEnabled());
    await nav("Overview");
    assert.equal(
      await page.evaluate(() => window.__motionCalls.filter((x) => x.tag === "circle").length),
      normal ? 12 : 0,
    );
    const beforeKeyboard = await page.evaluate(() => window.__motionCalls.length);
    await page.getByRole("link", { name: "Timeline", exact: true }).focus();
    await page.keyboard.press("Enter");
    assert.equal(await page.evaluate(() => window.__motionCalls.length), beforeKeyboard);

    for (const width of [1440, 390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      for (const tab of [
        "Overview",
        "Incidents",
        "Investigation",
        "Timeline",
        "Evidence",
        "Trace",
      ]) {
        await nav(tab);
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
          false,
          `${mount} ${width}px ${tab} overflow`,
        );
      }
      assert.ok(
        await page.locator(".workspace-nav").evaluate((n) =>
          [...n.querySelectorAll("a")].every((a) => {
            const r = a.getBoundingClientRect();
            return r.left >= 0 && r.right <= innerWidth;
          }),
        ),
      );
    }
    // Reload a shared fragment with no query string, then a forged investigation ID.
    await page.goto(origin + mount + "#investigation");
    await page
      .locator("#investigationDetail")
      .getByText(fixture.report.probableRootCause, { exact: true })
      .waitFor();
    await page.goto(origin + mount + "?investigationId=untrusted#investigation");
    await page
      .locator("#investigationDetail")
      .getByText(fixture.report.probableRootCause, { exact: true })
      .waitFor();
    assert.equal(new URL(page.url()).searchParams.get("investigationId"), fixture.investigation.id);
    assert.deepEqual(failures, []);
    assert.deepEqual(errors, []);
    assert.ok(requests.every(([method, corsOrigin]) => method === "GET" && corsOrigin === origin));
    console.log(
      `${mount}: 18 tab×width combinations, filters, exact download hash, all evidence tables/raw, reload, trace, deep link; GET-only local static requests (${requests.length}), zero errors.`,
    );
    if (process.env.SCREENSHOT_DIR) {
      await page.setViewportSize({ width: 1440, height: 960 });
      await nav("Overview");
      await page.screenshot({
        path: join(
          process.env.SCREENSHOT_DIR,
          mount === "/OpsPilot/" ? "pages-overview.png" : "portfolio-overview.png",
        ),
        fullPage: true,
      });
      await nav("Evidence");
      await page.locator("#evidencePanel").getByText("Query metrics", { exact: true }).click();
      await page.screenshot({
        path: join(
          process.env.SCREENSHOT_DIR,
          mount === "/OpsPilot/" ? "pages-evidence.png" : "portfolio-evidence.png",
        ),
        fullPage: true,
      });
      await page.setViewportSize({ width: 390, height: 844 });
      await nav("Overview");
      await page.screenshot({
        path: join(
          process.env.SCREENSHOT_DIR,
          mount === "/OpsPilot/" ? "pages-mobile.png" : "portfolio-mobile.png",
        ),
        fullPage: true,
      });
    }
    await page.close();
  }
  // Fail-closed: a missing fixture cannot silently fall back to the local API.
  const bad = await browser.newPage();
  const badRequests = [];
  await bad.route("**/*", (route) => {
    const u = new URL(route.request().url());
    badRequests.push([route.request().method(), u.pathname, u.origin]);
    if (u.pathname.endsWith("investigation.json")) return route.fulfill({ status: 404, body: "" });
    return route.continue();
  });
  await bad.goto(origin + mounts[0]);
  await bad
    .locator("#alertRegion")
    .getByText("Recorded investigation could not be loaded.", { exact: true })
    .waitFor();
  assert.ok(
    badRequests.every(
      ([m, p, o]) =>
        m === "GET" &&
        o === origin &&
        p.startsWith(mounts[0]) &&
        files.has(p.slice(mounts[0].length)),
    ),
  );
  assert.equal(await bad.locator("#runInvestigationButton").count(), 0);
  await bad.close();
  assert.ok(served.every(([method]) => method === "GET"));
  console.log("Recorded demo fail-closed check passed; no API fallback on missing data.");
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
