import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { streamQuery } from "../claude/agentClient.js";
import { buildOutcomePrompt } from "../claude/promptBuilders/outcome.js";
import { SseChannel } from "../sse/stream.js";

const OutcomeBodySchema = z.object({
  company: z.string().min(1),
  role: z.string().optional(),
  whatHappened: z.string().min(1),
});

export default async function outcomeRoutes(app: FastifyInstance) {
  app.post("/api/outcome", async (req, reply) => {
    const parsed = OutcomeBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "invalid_request" });
    }

    const prompt = buildOutcomePrompt(parsed.data);
    const abortController = new AbortController();
    const sse = new SseChannel(reply);
    reply.raw.on("close", () => abortController.abort());

    for await (const event of streamQuery(prompt, { abortController })) {
      sse.send(event.type, event);
    }
    sse.end();
  });
}
