import { describe, expect, it } from "vitest";
import {
  deploymentSchema,
  logEntrySchema,
  metricPointSchema,
  telemetryBatchSchema,
} from "./index.js";

describe("telemetryBatchSchema", () => {
  it("validates a minimal BeautyCorp telemetry batch", () => {
    const result = telemetryBatchSchema.safeParse({
      generatedAt: "2026-06-26T09:45:00.000Z",
      services: [
        {
          name: "recommendation-service",
          displayName: "Recommendation Service",
          description: "Synthetic service",
          ownerTeam: "personalization-platform",
          runtime: "nodejs",
          criticality: "critical",
        },
      ],
    });

    expect(result.success).toBe(true);
  });
});

// Zod 4 requires an explicit string-key schema on record fields. Preserve
// the externally accepted metadata and telemetry attribute value types.
describe("record contract compatibility", () => {
  const timestamp = "2026-06-26T09:45:00.000Z";
  it("retains arbitrary string keys and supported scalar attribute values", () => {
    const attributes = { trace: "sample", count: 2, retry: false };
    const log = { serviceName: "test", timestamp, level: "info", message: "sample" };
    const metric = {
      serviceName: "test",
      timestamp,
      metricName: "latency",
      metricValue: 1,
      unit: "ms",
    };
    expect(logEntrySchema.parse({ ...log, attributes }).attributes).toEqual(attributes);
    expect(metricPointSchema.parse({ ...metric, attributes }).attributes).toEqual(attributes);
    expect(logEntrySchema.parse(log).attributes).toEqual({});
    expect(
      logEntrySchema.safeParse({ ...log, attributes: { invalid: { nested: true } } }).success,
    ).toBe(false);
  });
  it("retains string-only deployment metadata", () => {
    const deployment = {
      serviceName: "test",
      version: "1",
      commitSha: "sample",
      deployedBy: "test",
      environment: "production",
      status: "succeeded",
      deployedAt: timestamp,
    };
    expect(
      deploymentSchema.parse({ ...deployment, metadata: { source: "fixture" } }).metadata,
    ).toEqual({ source: "fixture" });
    expect(deploymentSchema.parse(deployment).metadata).toEqual({});
    expect(deploymentSchema.safeParse({ ...deployment, metadata: { invalid: 1 } }).success).toBe(
      false,
    );
  });
});
