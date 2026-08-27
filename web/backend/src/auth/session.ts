import { getIronSession, type IronSession, type SessionOptions } from "iron-session";
import type { FastifyReply, FastifyRequest } from "fastify";
import { loadConfig } from "../config.js";

export interface SessionData {
  authenticated?: boolean;
  issuedAt?: number;
}

export function sessionOptions(): SessionOptions {
  const config = loadConfig();
  return {
    password: config.IRON_SESSION_PASSWORD,
    cookieName: "ajs_session",
    cookieOptions: {
      httpOnly: true,
      secure: config.NODE_ENV === "production",
      sameSite: "strict",
      // 30-day sliding expiry, re-issued on every authenticated request (see auth/plugin.ts).
      maxAge: 60 * 60 * 24 * 30,
    },
  };
}

export async function getSession(
  req: FastifyRequest,
  reply: FastifyReply,
): Promise<IronSession<SessionData>> {
  return getIronSession<SessionData>(req.raw, reply.raw, sessionOptions());
}
