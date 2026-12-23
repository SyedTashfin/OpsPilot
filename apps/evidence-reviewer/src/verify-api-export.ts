// Test-only subprocess entry used by the DB-gated API integration test. Not an MCP tool.
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const [file, investigationId] = process.argv.slice(2);
assert.ok(file && investigationId, "Expected saved test API detail and investigation ID");
const client = new Client({ name: "opspilot-db-integration-test", version: "1.0.0" });
try {
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [fileURLToPath(new URL("./main.js", import.meta.url)), "--bundle", file],
      stderr: "pipe",
    }),
  );
  async function call(name: string, args: Record<string, unknown> = {}) {
    const result = await client.callTool({ name, arguments: args });
    assert.ok("content" in result && Array.isArray(result.content));
    assert.ok(!("isError" in result && result.isError));
    const block = result.content[0] as { type: string; text?: string } | undefined;
    assert.ok(block?.type === "text" && block.text);
    assert.ok(!block.text.includes("private_test_marker"));
    assert.ok(!block.text.includes("Build structured investigation prompt"));
    return JSON.parse(block.text) as Record<string, unknown>;
  }
  const overview = await call("get_report");
  assert.equal((overview.investigation as Record<string, unknown>).id, investigationId);
  assert.equal((overview.investigation as Record<string, unknown>).model, "integration-test-model");
  assert.equal((overview.provenance as Record<string, unknown>).source, "user-supplied-unverified");
  assert.equal(overview.modelReportedConfidence, 0.88);
  const logs = await call("list_evidence", { source: "log" });
  assert.equal(logs.total, 1);
  const reference = (logs.items as Array<{ reference: string }>)[0]?.reference;
  assert.ok(reference);
  const log = await call("read_evidence", { source: "log", reference });
  assert.equal(log.status, "found");
  const data = (log.record as { data: { message: string; attributes: Record<string, unknown> } })
    .data;
  assert.equal(data.message, "feature_store_timeout after 750ms; retry_count=3");
  assert.deepEqual(data.attributes, { retry_count: 3, feature_store_timeout_ms: 750 });
  const metric = await call("read_evidence", { source: "metric", reference: "p95_latency_ms" });
  assert.deepEqual((metric.record as { data: object }).data, {
    metricName: "p95_latency_ms",
    unit: "ms",
    min: 220,
    max: 1640,
    avg: 930,
    samples: 2,
  });
  const checks = await call("check_report");
  const items = checks.items as Array<{ status: string; reference: string }>;
  assert.ok(items.some((x) => x.status === "reference_found" && x.reference === "p95_latency_ms"));
  assert.ok(
    items.some((x) => x.status === "missing_reference" && x.reference === "feature_store_timeout"),
  );
  assert.ok(
    items.some((x) => x.status === "missing_reference" && x.reference === "integration-test-chunk"),
  );
  console.log(
    "MCP API export: persisted synthetic detail, deterministic LLM; p95 aggregate 220–1640 (2 samples), log attributes projected, missing references flagged, raw steps omitted.",
  );
} finally {
  await client.close();
}
