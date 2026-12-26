import { describe, expect, it } from "vitest";
import { verifyComposeBindings } from "./check-compose-binding.mjs";

function rendered() {
  return {
    services: Object.fromEntries(
      [
        ["opspilot-postgres", 5432],
        ["ollama", 11434],
        ["opspilot-api", 4000],
        ["opspilot-web", 3000],
        ["langfuse-web", 3000],
        ["langfuse-minio", 9000],
      ].map(([name, target]) => [name, { ports: [{ target, host_ip: "127.0.0.1" }] }]),
    ),
  };
}

describe("rendered local Compose network boundary", () => {
  it("accepts all six loopback-only endpoints", () => {
    expect(() => verifyComposeBindings(rendered())).not.toThrow();
  });
  it.each(["0.0.0.0", "::", "", undefined])("rejects unsafe binding %s", (host_ip) => {
    const config = rendered();
    config.services["opspilot-api"].ports[0].host_ip = host_ip as string;
    expect(() => verifyComposeBindings(config)).toThrow("must bind 127.0.0.1");
  });
  it("rejects host mode, missing and additional ports", () => {
    const hostMode = { services: { ...rendered().services, rogue: { network_mode: "host" } } };
    expect(() => verifyComposeBindings(hostMode)).toThrow("host network mode");
    const missing = rendered();
    delete missing.services["ollama"];
    expect(() => verifyComposeBindings(missing)).toThrow("Missing expected local endpoints");
    const additional = rendered();
    additional.services["opspilot-api"].ports.push({ target: 9999, host_ip: "127.0.0.1" });
    expect(() => verifyComposeBindings(additional)).toThrow("unexpected or duplicate");
  });
});
