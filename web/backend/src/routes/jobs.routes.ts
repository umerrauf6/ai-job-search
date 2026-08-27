import type { FastifyInstance } from "fastify";
import { loadConfig } from "../config.js";
import { readSeenJobs } from "../repositories/seenJobsRepo.js";

export default async function jobsRoutes(app: FastifyInstance) {
  app.get("/api/jobs", async (_req, reply) => {
    const { repoRoot } = loadConfig();
    const { seen } = await readSeenJobs(repoRoot);
    const jobs = Object.entries(seen).map(([key, job]) => ({ key, ...job }));
    return reply.send({ jobs });
  });
}
