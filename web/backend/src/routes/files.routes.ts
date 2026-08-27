import path from "node:path";
import { readFile } from "node:fs/promises";
import type { FastifyInstance } from "fastify";
import { loadConfig } from "../config.js";

// Directories the web app is allowed to serve generated files from. Kept as
// an explicit allowlist (not "anything under repoRoot") so a malformed/crafted
// path parameter can never read arbitrary repo files (personal profile data,
// .env, etc.) through this route.
const SERVABLE_DIRS = ["reports"] as const;

const CONTENT_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".pdf": "application/pdf",
};

export default async function filesRoutes(app: FastifyInstance) {
  app.get<{ Params: { "*": string } }>("/api/files/*", async (req, reply) => {
    const { repoRoot } = loadConfig();
    const requested = req.params["*"];

    const topDir = requested.split("/")[0];
    if (!SERVABLE_DIRS.includes(topDir as (typeof SERVABLE_DIRS)[number])) {
      return reply.code(404).send({ error: "not_found" });
    }

    const resolved = path.resolve(repoRoot, requested);
    // Belt-and-suspenders against `..` traversal even though the allowlist
    // check above already blocks escaping to a non-servable top-level dir.
    if (!resolved.startsWith(path.join(repoRoot, topDir) + path.sep) && resolved !== path.join(repoRoot, topDir)) {
      return reply.code(400).send({ error: "invalid_path" });
    }

    try {
      const contents = await readFile(resolved);
      const ext = path.extname(resolved);
      reply.header("Content-Type", CONTENT_TYPES[ext] ?? "application/octet-stream");
      return reply.send(contents);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        return reply.code(404).send({ error: "not_found" });
      }
      throw err;
    }
  });
}
