import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

// Validate rendered `docker compose config --format json`, not unchecked YAML.
// Local development exposes unauthenticated services and demo credentials.
export function verifyComposeBindings(config) {
  const expected = new Set([
    "opspilot-postgres:5432",
    "ollama:11434",
    "opspilot-api:4000",
    "opspilot-web:3000",
    "langfuse-web:3000",
    "langfuse-minio:9000",
  ]);
  if (!config || typeof config.services !== "object" || !config.services) {
    throw new Error("Missing rendered Compose services");
  }
  for (const [name, service] of Object.entries(config.services)) {
    if (service.network_mode === "host") {
      throw new Error(`${name}: host network mode bypasses published-port checks`);
    }
    for (const port of service.ports ?? []) {
      if (typeof port !== "object" || port.host_ip !== "127.0.0.1") {
        throw new Error(`${name}: published ports must bind 127.0.0.1`);
      }
      if (!expected.delete(`${name}:${port.target}`)) {
        throw new Error(`${name}: unexpected or duplicate published port`);
      }
    }
  }
  if (expected.size > 0) {
    throw new Error(`Missing expected local endpoints: ${[...expected].join(", ")}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  verifyComposeBindings(JSON.parse(readFileSync(0, "utf8")));
  console.log("Six expected development endpoints bind IPv4 loopback only.");
}
