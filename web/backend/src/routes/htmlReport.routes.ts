import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { streamQuery } from "../claude/agentClient.js";
import { buildHtmlReportPrompt } from "../claude/promptBuilders/htmlReport.js";
import { SseChannel } from "../sse/stream.js";

const HtmlReportBodySchema = z.object({ outputPath: z.string().optional() });

const DEFAULT_REPORT_PATH = "reports/application-dashboard.html";

export default async function htmlReportRoutes(app: FastifyInstance) {
  app.post("/api/html-report/generate", async (req, reply) => {
    const parsed = HtmlReportBodySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return reply.code(400).send({ error: "invalid_request" });
    }

    const outputPath = parsed.data.outputPath ?? DEFAULT_REPORT_PATH;
    const prompt = buildHtmlReportPrompt({ outputPath: parsed.data.outputPath });
    const abortController = new AbortController();

    const sse = new SseChannel(reply);
    reply.raw.on("close", () => abortController.abort());

    let succeeded = false;
    for await (const event of streamQuery(prompt, { abortController })) {
      sse.send(event.type, event);
      if (event.type === "result") succeeded = !event.isError;
    }
    // The output path is deterministic (default or caller-supplied), not
    // parsed from the model's free-text reply - the frontend fetches it via
    // /api/files/<outputPath>. Only advertise it when the run actually
    // succeeded: an auth failure or crash still reaches this line having
    // written nothing, and a "done" carrying a path to a file that was never
    // created would dead-end the UI's link at a 404.
    sse.send("done", succeeded ? { outputPath } : { failed: true });
    sse.end();
  });
}
