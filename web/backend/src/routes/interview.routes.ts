import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { resumeStreamQuery, streamQuery } from "../claude/agentClient.js";
import {
  buildInterviewPrepPrompt,
  buildRoleplayStartPrompt,
  buildRoleplayTurnPrompt,
} from "../claude/promptBuilders/interview.js";
import { createFlow, getFlow } from "../claude/sessionStore.js";
import { SseChannel } from "../sse/stream.js";

const PrepBodySchema = z.object({
  company: z.string().min(1),
  role: z.string().optional(),
  stage: z.string().min(1),
  date: z.string().optional(),
  format: z.string().optional(),
  interviewers: z.string().optional(),
});

const TurnBodySchema = z.object({ message: z.string().min(1) });

export default async function interviewRoutes(app: FastifyInstance) {
  // Builds the Step 3 prep pack and, on success, opens a flow the roleplay
  // routes below resume - so a mock interview always has the prep pack,
  // STAR examples, and company research already in its session context.
  app.post("/api/interview/prep", async (req, reply) => {
    const parsed = PrepBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "invalid_request" });
    }

    const prompt = buildInterviewPrepPrompt(parsed.data);
    const abortController = new AbortController();
    const sse = new SseChannel(reply);
    reply.raw.on("close", () => abortController.abort());

    let sessionId: string | null = null;
    let succeeded = false;
    for await (const event of streamQuery(prompt, { abortController })) {
      sse.send(event.type, event);
      if (event.type === "result") {
        sessionId = event.sessionId;
        succeeded = !event.isError;
      }
    }

    if (succeeded && sessionId) {
      const flowId = createFlow(sessionId, "interview");
      sse.send("flow", { flowId });
    } else {
      sse.send("flow", { failed: true });
    }
    sse.end();
  });

  app.post<{ Params: { flowId: string } }>(
    "/api/interview/roleplay/:flowId/start",
    async (req, reply) => {
      const flow = getFlow(req.params.flowId, "interview");
      if (!flow) {
        return reply.code(404).send({ error: "unknown_or_expired_flow" });
      }

      const abortController = new AbortController();
      const sse = new SseChannel(reply);
      reply.raw.on("close", () => abortController.abort());

      for await (const event of resumeStreamQuery(flow.sessionId, buildRoleplayStartPrompt(), {
        abortController,
      })) {
        sse.send(event.type, event);
      }
      sse.end();
    },
  );

  app.post<{ Params: { flowId: string } }>(
    "/api/interview/roleplay/:flowId/turn",
    async (req, reply) => {
      const flow = getFlow(req.params.flowId, "interview");
      if (!flow) {
        return reply.code(404).send({ error: "unknown_or_expired_flow" });
      }

      const parsed = TurnBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: "invalid_request" });
      }

      const abortController = new AbortController();
      const sse = new SseChannel(reply);
      reply.raw.on("close", () => abortController.abort());

      for await (const event of resumeStreamQuery(
        flow.sessionId,
        buildRoleplayTurnPrompt(parsed.data.message),
        { abortController },
      )) {
        sse.send(event.type, event);
      }
      sse.end();
    },
  );
}
