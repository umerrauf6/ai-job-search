import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { streamQuery } from "../claude/agentClient.js";
import { buildRankPrompt } from "../claude/promptBuilders/rank.js";
import { SseChannel } from "../sse/stream.js";

const RankBodySchema = z.object({
  focus: z.string().optional(),
  all: z.boolean().optional(),
  top: z.number().int().positive().optional(),
});

export default async function rankRoutes(app: FastifyInstance) {
  app.post("/api/rank/run", async (req, reply) => {
    const parsed = RankBodySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return reply.code(400).send({ error: "invalid_request" });
    }

    const prompt = buildRankPrompt(parsed.data);
    const abortController = new AbortController();

    const sse = new SseChannel(reply);
    reply.raw.on("close", () => abortController.abort());

    for await (const event of streamQuery(prompt, { abortController })) {
      sse.send(event.type, event);
    }
    sse.end();
  });
}
