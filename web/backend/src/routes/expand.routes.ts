import type { FastifyInstance } from "fastify";
import { resumeStreamQuery, streamQuery } from "../claude/agentClient.js";
import {
  buildExpandCommitPrompt,
  buildExpandProposePrompt,
  EXPAND_PROPOSE_STOP_APPEND,
} from "../claude/promptBuilders/expand.js";
import { createFlow, getFlow } from "../claude/sessionStore.js";
import { SseChannel } from "../sse/stream.js";

export default async function expandRoutes(app: FastifyInstance) {
  app.post("/api/expand/propose", async (req, reply) => {
    const abortController = new AbortController();
    const sse = new SseChannel(reply);
    reply.raw.on("close", () => abortController.abort());

    let sessionId: string | null = null;
    let succeeded = false;
    for await (const event of streamQuery(buildExpandProposePrompt(), {
      abortController,
      systemPrompt: { type: "preset", preset: "claude_code", append: EXPAND_PROPOSE_STOP_APPEND },
    })) {
      sse.send(event.type, event);
      if (event.type === "result") {
        sessionId = event.sessionId;
        succeeded = !event.isError;
      }
    }

    if (succeeded && sessionId) {
      const flowId = createFlow(sessionId, "expand");
      sse.send("flow", { flowId });
    } else {
      sse.send("flow", { failed: true });
    }
    sse.end();
  });

  app.post<{ Params: { flowId: string } }>("/api/expand/:flowId/commit", async (req, reply) => {
    const flow = getFlow(req.params.flowId, "expand");
    if (!flow) {
      return reply.code(404).send({ error: "unknown_or_expired_flow" });
    }

    const abortController = new AbortController();
    const sse = new SseChannel(reply);
    reply.raw.on("close", () => abortController.abort());

    for await (const event of resumeStreamQuery(flow.sessionId, buildExpandCommitPrompt(), {
      abortController,
    })) {
      sse.send(event.type, event);
    }
    sse.end();
  });
}
