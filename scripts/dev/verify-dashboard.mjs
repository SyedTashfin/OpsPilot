// Optional interactive regression smoke. Uses the real Node-served web app and
// intercepted HTTP fixtures; no backend database, model, or external network.
// First `pnpm --filter @opspilot/web build`. Install Playwright separately or
// set PLAYWRIGHT_MODULE_PATH to a compatible local playwright package path.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
process.env.NODE_ENV = "test";
const { handleDashboardRequest } = await import("../../apps/web/dist/main.js");
const recorded = JSON.parse(
  await readFile(
    new URL("../../docs/assets/demo/opspilot-recorded-run-2026-12-23.json", import.meta.url),
    "utf8",
  ),
);
const id = recorded.incident.id;
const investigationId = recorded.investigation.id;
const incident = recorded.incident;
const attackText = '<img src=x onerror="window.__fixtureExecuted=true">';
const second = {
  id: "fixture-other-incident",
  title: "Checkout timeout (test fixture) " + attackText,
  serviceName: "checkout-service",
  status: "detected",
  severity: "sev3",
  detectedAt: "2026-06-25T13:00:00Z",
};
const report = recorded.report;
const detail = {
  ...recorded.investigation,
  ...report,
  toolCalls: structuredClone(recorded.toolCalls),
  steps: [
    { stepType: "prompt", content: "Synthetic test fixture " + attackText },
    {
      stepType: "final",
      content: "{ deliberately invalid JSON in test fixture",
      createdAt: report.generatedAt,
    },
  ],
};
detail.toolCalls[0].output[0].message += " " + attackText;
const server = createServer(handleDashboardRequest);
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;
process.env.WEB_PUBLIC_API_URL = base;
let browser;
let empty = false;
let runFail = false;
let posts = 0;
try {
  browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== base) return route.abort();
    if (!url.pathname.startsWith("/api/")) return route.continue();
    let body;
    if (url.pathname === "/api/health")
      body = { status: "ok", services: { database: "ok", ollama: "ok", langfuse: "error" } };
    else if (url.pathname === "/api/llm/status")
      body = { provider: detail.provider, model: detail.model, health: { available: true } };
    else if (url.pathname === "/api/incidents") body = { items: empty ? [] : [incident, second] };
    else if (
      url.pathname === `/api/incidents/${id}/investigations` &&
      route.request().method() === "POST"
    ) {
      posts += 1;
      if (runFail) return route.fulfill({ status: 500, body: "{}" });
      body = { investigationId, report };
    } else if (url.pathname === `/api/investigations/${investigationId}`) body = detail;
    else if (url.pathname === `/api/investigations/${investigationId}/report`) body = report;
    else return route.fulfill({ status: 404, body: "{}" });
    return route.fulfill({ contentType: "application/json", body: JSON.stringify(body) });
  });
  // Initial deep-link resolves the same incident and report.
  await page.goto(`${base}/?investigationId=${investigationId}#investigation`);
  await page
    .locator("#investigationDetail")
    .getByText(report.probableRootCause, { exact: true })
    .waitFor();
  assert.ok((await page.locator("#investigationDetail").textContent()).includes("not calibrated"));
  assert.ok(
    (await page.locator("#investigationDetail").textContent()).includes(
      report.recommendedNextDiagnostics[0],
    ),
  );
  await page.getByText("Technical context", { exact: true }).click();
  assert.ok((await page.locator("#investigationDetail").textContent()).includes(attackText));
  async function nav(name) {
    await page.getByRole("link", { name, exact: true }).click();
  }
  await nav("Evidence");
  assert.equal(await page.locator("#investigation").isVisible(), false);
  const log = page
    .locator("#evidencePanel > details")
    .filter({ has: page.locator("summary > span:first-child", { hasText: /^Query logs$/ }) });
  await log.locator("summary").first().click();
  assert.ok(await log.locator("table").count());
  assert.ok((await log.textContent()).includes(attackText));
  assert.equal(await page.locator('img[src="x"]').count(), 0);
  assert.equal(await page.evaluate(() => window.__fixtureExecuted), undefined);
  await nav("Timeline");
  assert.equal(await page.locator("#timelineList .timeline-item:not(.timeline-head)").count(), 6);
  await page.goBack();
  assert.ok(await page.locator("#evidence").isVisible());
  await nav("Trace");
  assert.ok(await page.getByRole("button", { name: "Trace unavailable" }).isDisabled());
  await nav("Incidents");
  await page.locator("#searchInput").fill("checkout");
  assert.equal(await page.locator("#incidentRows tr[data-incident-id]").count(), 1);
  await page.locator("#severityFilter").selectOption("sev2");
  assert.equal(await page.locator("#incidentRows tr[data-incident-id]").count(), 0);
  await page.locator("#searchInput").fill("");
  await page.locator("#severityFilter").selectOption("all");
  await page.locator(`[data-incident-id="${second.id}"] button`).click();
  assert.ok((await page.locator("#overview-title").textContent()).includes(attackText));
  assert.equal(await page.locator('img[src="x"]').count(), 0);
  await nav("Investigation");
  assert.equal(
    await page
      .locator("#investigationDetail")
      .getByText(report.probableRootCause, { exact: true })
      .count(),
    0,
  );
  await nav("Incidents");
  await page.locator(`[data-incident-id="${id}"] button`).click();
  await page.locator("#runInvestigationButton").click();
  await page
    .locator("#investigationDetail")
    .getByText(report.probableRootCause, { exact: true })
    .waitFor();
  await page.waitForFunction(() => !document.getElementById("runInvestigationButton").disabled);
  assert.equal(posts, 1);
  runFail = true;
  await page.locator("#runInvestigationButton").click();
  await page
    .locator("#alertRegion")
    .getByText(/failed/i)
    .waitFor();
  assert.equal(posts, 2);
  assert.ok(await page.locator("#runInvestigationButton").isEnabled());
  await page.locator("#refreshButton").click();
  await page
    .locator("#investigationDetail")
    .getByText(report.probableRootCause, { exact: true })
    .waitFor();
  await page.waitForFunction(() => !document.getElementById("refreshButton").disabled);
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await nav("Overview");
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
    );
    const navVisible = await page.locator(".workspace-nav").evaluate((n) =>
      [...n.querySelectorAll("a")].every((a) => {
        const r = a.getBoundingClientRect();
        return r.left >= 0 && r.right <= innerWidth;
      }),
    );
    assert.ok(navVisible, "Navigation must fit at width " + width);
  }
  empty = true;
  await page.goto(base);
  await page.waitForFunction(
    () => document.getElementById("overview-title").textContent === "No incidents detected",
  );
  assert.ok(await page.locator("#runInvestigationButton").isDisabled());
  assert.deepEqual(pageErrors, []);
  console.log(
    "Dashboard browser regression passed (mocked API; no inference): deep link, history, navigation, filtering, report isolation, evidence table escaping, run/error/refresh, empty state, 1440/390/320 px.",
  );
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
