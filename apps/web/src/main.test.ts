import { createHash } from "node:crypto";
import { Script } from "node:vm";
import { describe, expect, it } from "vitest";
import { createDashboardHtml, resolveDashboardConfig } from "./dashboard.js";
import { createHealthResponse, getServiceName } from "./main.js";
import { clientScript } from "./static/app.js";
import { fontAssets, readFontAsset } from "./static/fonts.js";
import { dashboardStyles } from "./static/styles.js";

describe("@opspilot/web", () => {
  it("exposes its service name", () => {
    expect(getServiceName()).toBe("@opspilot/web");
  });

  it("returns a ready health payload", () => {
    expect(createHealthResponse()).toEqual({ service: "@opspilot/web", status: "ready" });
  });

  it("resolves dashboard configuration from environment", () => {
    expect(
      resolveDashboardConfig({
        WEB_PUBLIC_API_URL: "http://api.local",
        WEB_PUBLIC_LANGFUSE_URL: "http://langfuse.local",
      }),
    ).toEqual({
      apiBaseUrl: "http://api.local",
      langfuseBaseUrl: "http://langfuse.local",
    });
  });

  it("renders the production dashboard shell", () => {
    const html = createDashboardHtml({
      apiBaseUrl: "http://api.local",
      langfuseBaseUrl: "http://langfuse.local",
    });

    expect(html).toContain("AI Investigation Dashboard");
    expect(html).toContain("Incident list");
    expect(html).toContain("Tool timeline");
    expect(html).toContain("Evidence panel");
    expect(html).toContain("Langfuse integration");
    expect(html).toContain('"apiBaseUrl":"http://api.local"');
  });

  it("keeps all six workspace sections addressable and avoids external font requests", () => {
    const html = createDashboardHtml();
    for (const route of [
      "overview",
      "incidents",
      "investigation",
      "timeline",
      "evidence",
      "langfuse",
    ]) {
      expect(html).toContain(`href="#${route}" data-route="${route}"`);
      expect(html).toContain(`data-section="${route}"`);
    }
    expect(html).toContain('aria-label="Incident workspace"');
    expect(html).toContain('aria-live="polite"');
    expect(html).not.toContain("fonts.googleapis.com");
  });

  it("serializes dashboard configuration without exposing HTML script termination", () => {
    const html = createDashboardHtml({
      apiBaseUrl: "</script><img src=x onerror=alert(1)>",
      langfuseBaseUrl: "http://langfuse.local",
    });
    expect(html).not.toContain("</script><img");
    expect(html).toContain("\\u003c/script>\\u003cimg");
    const uppercase = createDashboardHtml({
      apiBaseUrl: "</SCRIPT><IMG SRC=x>",
      langfuseBaseUrl: "http://langfuse.local",
    });
    expect(uppercase).not.toContain("</SCRIPT><IMG");
    expect(uppercase).toContain("\\u003c/SCRIPT>\\u003cIMG");
    // The browser receives a valid ordinary script, not a second injected element.
    expect(() => new Script(clientScript)).not.toThrow();
  });

  it("renders a fail-closed recorded demo with relative assets and no live Run control", () => {
    const html = createDashboardHtml({ mode: "recorded" });
    // This is the generated shell, not a sanitizer for arbitrary HTML.
    const inline = html.split("<script>")[1]?.split("</script>")[0];
    expect(inline).toBeTruthy();
    const hash = createHash("sha256")
      .update(inline ?? "")
      .digest("base64");
    expect(html).toContain(`'sha256-${hash}'`);
    expect(html).toContain("connect-src 'self'");
    expect(html).toContain('data-mode="recorded"');
    expect(html).toContain('href="./assets/styles.css"');
    expect(html).toContain('src="./assets/app.js"');
    expect(html).toContain('href="./investigation.json" download');
    expect(html).toContain("Recorded demo · synthetic data");
    expect(html).toContain("Run locally");
    expect(html).not.toContain('id="runInvestigationButton"');
    expect(html).not.toContain("http://localhost");
    const local = createDashboardHtml();
    expect(local).toContain('id="runInvestigationButton"');
    expect(local).not.toContain('id="localRunLink"');
  });

  it("uses only bundled, licensed fonts in the editorial workspace", () => {
    expect(createDashboardHtml({ mode: "recorded" })).toContain("font-src 'self'");
    expect(dashboardStyles).toContain('"Barlow Condensed"');
    expect(dashboardStyles).toContain('"Instrument Sans"');
    expect(dashboardStyles).not.toContain("fonts.googleapis.com");
    for (const name of fontAssets) {
      const asset = readFontAsset(name);
      expect(asset?.length).toBeGreaterThan(1000);
      if (name.endsWith(".woff2")) expect(asset?.subarray(0, 4).toString()).toBe("wOF2");
      else expect(asset?.toString()).toContain("SIL OPEN FONT LICENSE");
    }
    expect(readFontAsset("../../README.md")).toBeUndefined();
  });

  it("serves static dashboard assets with key UI hooks", () => {
    expect(dashboardStyles).toContain("--accent");
    expect(dashboardStyles).toContain("@media");
    expect(clientScript).toContain("/api/incidents");
    expect(clientScript).toContain("/api/llm/status");
    expect(clientScript).toContain("investigationId");
    expect(clientScript).toContain("Open in Langfuse");
  });
});
