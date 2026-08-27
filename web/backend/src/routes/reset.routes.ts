import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { resumeStreamQuery, streamQuery } from "../claude/agentClient.js";
import {
  buildResetExecutePrompt,
  buildResetPreviewPrompt,
  RESET_PREVIEW_STOP_APPEND,
  type ResetScope,
} from "../claude/promptBuilders/reset.js";
import { createFlow, getFlow } from "../claude/sessionStore.js";
import { SseChannel } from "../sse/stream.js";

const ScopeSchema = z.enum(["profile", "documents", "all"]);
const PreviewBodySchema = z.object({ scope: ScopeSchema });
const ExecuteBodySchema = z.object({ confirmText: z.string() });

export default async function resetRoutes(app: FastifyInstance) {
  app.post("/api/reset/preview", async (req, reply) => {
    const parsed = PreviewBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "invalid_request" });
    }

    const scope: ResetScope = parsed.data.scope;
    const abortController = new AbortController();
    const sse = new SseChannel(reply);
    reply.raw.on("close", () => abortController.abort());

    let sessionId: string | null = null;
    let succeeded = false;
    for await (const event of streamQuery(buildResetPreviewPrompt(scope), {
      abortController,
      systemPrompt: { type: "preset", preset: "claude_code", append: RESET_PREVIEW_STOP_APPEND },
    })) {
      sse.send(event.type, event);
      if (event.type === "result") {
        sessionId = event.sessionId;
        succeeded = !event.isError;
      }
    }

    if (succeeded && sessionId) {
      const flowId = createFlow(sessionId, "reset");
      sse.send("flow", { flowId, scope });
    } else {
      sse.send("flow", { failed: true });
    }
    sse.end();
  });

  app.post<{ Params: { flowId: string } }>("/api/reset/:flowId/execute", async (req, reply) => {
    // The exact-match check happens server-side, before any Claude call and
    // before the flowId lookup even matters for this check - a client cannot
    // talk this route into executing by any means other than the literal
    // string "RESET", regardless of what UI state it claims led here.
    const parsed = ExecuteBodySchema.safeParse(req.body);
    if (!parsed.success || parsed.data.confirmText !== "RESET") {
      return reply.code(400).send({ error: "confirmation_required", expected: "RESET" });
    }

    const flow = getFlow(req.params.flowId, "reset");
    if (!flow) {
      return reply.code(404).send({ error: "unknown_or_expired_flow" });
    }

    const abortController = new AbortController();
    const sse = new SseChannel(reply);
    reply.raw.on("close", () => abortController.abort());

    for await (const event of resumeStreamQuery(flow.sessionId, buildResetExecutePrompt(), {
      abortController,
    })) {
      sse.send(event.type, event);
    }
    sse.end();
  });
}
