import { Script } from "node:vm";
import { describe, expect, it } from "vitest";
import { createDashboardHtml, resolveDashboardConfig } from "./dashboard.js";
import { createHealthResponse, getServiceName } from "./main.js";
import { clientScript } from "./static/app.js";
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
    // The browser receives a valid ordinary script, not a second injected element.
    expect(() => new Script(clientScript)).not.toThrow();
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
