import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { verifyPassword } from "../auth/password.js";
import { getSession } from "../auth/session.js";
import { loadConfig } from "../config.js";

const LoginBodySchema = z.object({ password: z.string().min(1) });

export default async function authRoutes(app: FastifyInstance) {
  // Rate-limited specifically: this is the one unauthenticated route in the app.
  app.post(
    "/api/auth/login",
    {
      config: {
        rateLimit: { max: 5, timeWindow: "15 minutes" },
      },
    },
    async (req, reply) => {
      const parsed = LoginBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: "invalid_request" });
      }

      const config = loadConfig();
      const ok = await verifyPassword(config.ADMIN_PASSWORD_HASH, parsed.data.password);
      if (!ok) {
        return reply.code(401).send({ error: "invalid_credentials" });
      }

      const session = await getSession(req, reply);
      session.authenticated = true;
      session.issuedAt = Date.now();
      await session.save();
      return reply.send({ ok: true });
    },
  );

  app.post("/api/auth/logout", async (req, reply) => {
    const session = await getSession(req, reply);
    session.destroy();
    return reply.send({ ok: true });
  });

  app.get("/api/auth/me", async (req, reply) => {
    const session = await getSession(req, reply);
    return reply.send({ authenticated: Boolean(session.authenticated) });
  });
}
