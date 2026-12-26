import cors from "@fastify/cors";
import type { FastifyInstance } from "fastify";

// The demo's browser is served at the documented loopback dashboard endpoint.
// This rejects foreign browser-origin requests before route handlers run. It is
// deliberately not authentication: local scripts and internal services have no Origin.
const dashboardOrigins = ["http://localhost:3000", "http://127.0.0.1:3000"];

export async function registerLocalBrowserBoundary(app: FastifyInstance): Promise<void> {
  app.addHook("onRequest", async (request, reply) => {
    const origin = request.headers.origin;
    if (origin !== undefined && !dashboardOrigins.includes(origin)) {
      return reply.code(403).send({ error: "Browser origin is not the local OpsPilot dashboard" });
    }
  });
  await app.register(cors, { origin: dashboardOrigins });
}
