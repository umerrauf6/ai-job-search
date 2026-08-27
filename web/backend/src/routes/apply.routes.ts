import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { resumeStreamQuery, streamQuery } from "../claude/agentClient.js";
import {
  buildApplyDraftPrompt,
  buildApplyEvaluatePrompt,
  EVALUATE_STOP_APPEND,
  extractDraftResult,
} from "../claude/promptBuilders/apply.js";
import { createFlow, getFlow } from "../claude/sessionStore.js";
import { SseChannel } from "../sse/stream.js";

const EvaluateBodySchema = z.object({ posting: z.string().min(1) });

export default async function applyRoutes(app: FastifyInstance) {
  app.post("/api/apply/evaluate", async (req, reply) => {
    const parsed = EvaluateBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "invalid_request" });
    }

    const prompt = buildApplyEvaluatePrompt(parsed.data.posting);
    const abortController = new AbortController();

    const sse = new SseChannel(reply);
    reply.raw.on("close", () => abortController.abort());

    let sessionId: string | null = null;
    let succeeded = false;
    for await (const event of streamQuery(prompt, {
      abortController,
      systemPrompt: { type: "preset", preset: "claude_code", append: EVALUATE_STOP_APPEND },
    })) {
      sse.send(event.type, event);
      if (event.type === "result") {
        sessionId = event.sessionId;
        succeeded = !event.isError;
      }
    }

    if (succeeded && sessionId) {
      const flowId = createFlow(sessionId, "apply");
      sse.send("flow", { flowId });
    } else {
      sse.send("flow", { failed: true });
    }
    sse.end();
  });

  app.post<{ Params: { flowId: string } }>("/api/apply/:flowId/draft", async (req, reply) => {
    const flow = getFlow(req.params.flowId, "apply");
    if (!flow) {
      // This 404 IS the security boundary: there is no code path from here
      // to resuming a session without a prior /evaluate call having created
      // this flow. See plan doc's "non-negotiable invariant".
      return reply.code(404).send({ error: "unknown_or_expired_flow" });
    }

    const abortController = new AbortController();
    const sse = new SseChannel(reply);
    reply.raw.on("close", () => abortController.abort());

    let textAccumulator = "";
    let succeeded = false;
    for await (const event of resumeStreamQuery(flow.sessionId, buildApplyDraftPrompt(), {
      abortController,
    })) {
      sse.send(event.type, event);
      if (event.type === "text") textAccumulator += event.text + "\n";
      if (event.type === "result") succeeded = !event.isError;
    }

    const files = succeeded ? extractDraftResult(textAccumulator) : null;
    sse.send("done", files ? { ...files } : { failed: !succeeded, filesUnknown: succeeded && !files });
    sse.end();
  });
}
