import Fastify, { type FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { registerLocalBrowserBoundary } from "./browser-boundary.js";

let app: FastifyInstance;
let mutations: number;

beforeEach(async () => {
  app = Fastify();
  mutations = 0;
  await registerLocalBrowserBoundary(app);
  app.post("/mutate", () => ({ mutations: ++mutations }));
  await app.ready();
});
afterEach(() => app.close());

describe("loopback dashboard browser boundary", () => {
  it.each(["http://localhost:3000", "http://127.0.0.1:3000"])(
    "accepts the documented dashboard origin %s",
    async (origin) => {
      const response = await app.inject({ method: "POST", url: "/mutate", headers: { origin } });
      expect(response.statusCode).toBe(200);
      expect(response.headers["access-control-allow-origin"]).toBe(origin);
      expect(mutations).toBe(1);
    },
  );
  it.each(["https://example.invalid", "null", "http://localhost:3000.example.invalid"])(
    "rejects an unrelated browser origin before side effects: %s",
    async (origin) => {
      const response = await app.inject({ method: "POST", url: "/mutate", headers: { origin } });
      expect(response.statusCode).toBe(403);
      expect(response.headers["access-control-allow-origin"]).toBeUndefined();
      expect(mutations).toBe(0);
    },
  );
  it("preserves originless CLI and internal service calls", async () => {
    const response = await app.inject({ method: "POST", url: "/mutate" });
    expect(response.statusCode).toBe(200);
    expect(mutations).toBe(1);
  });
  it("allows local JSON preflight but rejects foreign preflight", async () => {
    for (const [origin, expected] of [
      ["http://localhost:3000", 204],
      ["https://example.invalid", 403],
    ] as const) {
      const response = await app.inject({
        method: "OPTIONS",
        url: "/mutate",
        headers: {
          origin,
          "access-control-request-method": "POST",
          "access-control-request-headers": "content-type",
        },
      });
      expect(response.statusCode).toBe(expected);
    }
    expect(mutations).toBe(0);
  });
});
