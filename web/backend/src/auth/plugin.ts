import fp from "fastify-plugin";
import type { FastifyInstance } from "fastify";
import { getSession } from "./session.js";

// Public routes that must work without a session cookie. Keep this list minimal —
// every other /api/* route is gated by the onRequest hook below.
const PUBLIC_PATHS = new Set(["/api/auth/login", "/api/auth/me", "/api/health"]);

export default fp(async function authPlugin(app: FastifyInstance) {
  app.addHook("onRequest", async (req, reply) => {
    if (!req.url.startsWith("/api/")) return; // static frontend assets are unauthenticated
    if (PUBLIC_PATHS.has(req.url.split("?")[0]!)) return;

    const session = await getSession(req, reply);
    if (!session.authenticated) {
      reply.code(401).send({ error: "unauthenticated" });
      return reply;
    }
    // Sliding expiry: touch the session on every authenticated request.
    session.issuedAt = Date.now();
    await session.save();
  });
});
