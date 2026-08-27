import type { FastifyInstance } from "fastify";
import { loadConfig } from "../config.js";
import { readTrackerRows } from "../repositories/trackerRepo.js";

export default async function trackerRoutes(app: FastifyInstance) {
  app.get("/api/tracker", async (_req, reply) => {
    const { repoRoot } = loadConfig();
    const rows = await readTrackerRows(repoRoot);
    return reply.send({ rows });
  });
}
