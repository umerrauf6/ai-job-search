import type { FastifyInstance } from "fastify";
import { loadConfig } from "../config.js";
import { readSeenJobs } from "../repositories/seenJobsRepo.js";

export default async function jobsRoutes(app: FastifyInstance) {
  app.get("/api/jobs", async (_req, reply) => {
    const { repoRoot } = loadConfig();
    const { seen } = await readSeenJobs(repoRoot);
    // zod v4 infers z.record(z.string(), T) values as `T | undefined` (no key
    // is guaranteed present) - safe to assert defined here since we're only
    // ever iterating keys Object.entries just gave us from this same object.
    const jobs = Object.entries(seen).map(([key, job]) => ({ key, ...job! }));
    return reply.send({ jobs });
  });
}
