import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { streamQuery } from "../claude/agentClient.js";
import { buildScrapePrompt } from "../claude/promptBuilders/scrape.js";
import { SseChannel } from "../sse/stream.js";

const ScrapeBodySchema = z.object({ focus: z.string().optional() });

export default async function scrapeRoutes(app: FastifyInstance) {
  app.post("/api/scrape/run", async (req, reply) => {
    const parsed = ScrapeBodySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return reply.code(400).send({ error: "invalid_request" });
    }

    const prompt = buildScrapePrompt(parsed.data.focus);
    const abortController = new AbortController();

    const sse = new SseChannel(reply);
    reply.raw.on("close", () => abortController.abort());

    for await (const event of streamQuery(prompt, { abortController })) {
      sse.send(event.type, event);
    }
    sse.end();
  });
}
