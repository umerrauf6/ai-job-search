import path from "node:path";
import { readdir } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { FastifyInstance } from "fastify";
import { SetupFormSchema } from "@ai-job-search/shared";
import { loadConfig } from "../config.js";
import { streamQuery } from "../claude/agentClient.js";
import { buildSetupPrompt } from "../claude/promptBuilders/setup.js";
import { SseChannel } from "../sse/stream.js";

const execFileAsync = promisify(execFile);

const DOCUMENT_SUBFOLDERS = ["cv", "linkedin", "diplomas", "references", "applications"] as const;

async function inventoryDocuments(repoRoot: string): Promise<Record<string, string[]>> {
  const inventory: Record<string, string[]> = {};
  for (const sub of DOCUMENT_SUBFOLDERS) {
    try {
      const entries = await readdir(path.join(repoRoot, "documents", sub));
      inventory[sub] = entries.filter((e) => e !== ".gitkeep");
    } catch {
      inventory[sub] = [];
    }
  }
  return inventory;
}

// Mirrors setup.md Step 0's privacy check: warn if origin is a public GitHub
// fork of the template, since /setup writes personal data into tracked
// files. Best-effort and degrades silently - a network failure or rate limit
// here must never block the setup flow, only skip the warning.
async function checkGitOriginPrivacy(
  repoRoot: string,
): Promise<{ origin: string | null; isPublicFork: boolean | null }> {
  let origin: string | null = null;
  try {
    const { stdout } = await execFileAsync("git", ["remote", "get-url", "origin"], { cwd: repoRoot });
    origin = stdout.trim();
  } catch {
    return { origin: null, isPublicFork: null };
  }

  const match = origin.match(/github\.com[:/]([^/]+)\/([^/.]+?)(?:\.git)?$/);
  if (!match) return { origin, isPublicFork: null };

  try {
    const res = await fetch(`https://api.github.com/repos/${match[1]}/${match[2]}`, {
      headers: { Accept: "application/vnd.github+json" },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return { origin, isPublicFork: null };
    const data = (await res.json()) as { fork?: boolean; private?: boolean };
    return { origin, isPublicFork: Boolean(data.fork) && data.private === false };
  } catch {
    return { origin, isPublicFork: null };
  }
}

export default async function setupRoutes(app: FastifyInstance) {
  app.get("/api/setup/detect", async (_req, reply) => {
    const { repoRoot } = loadConfig();
    const [documents, gitPrivacy] = await Promise.all([
      inventoryDocuments(repoRoot),
      checkGitOriginPrivacy(repoRoot),
    ]);
    return reply.send({ documents, ...gitPrivacy });
  });

  app.post("/api/setup/run", async (req, reply) => {
    const parsed = SetupFormSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "invalid_request", issues: parsed.error.issues });
    }

    const prompt = buildSetupPrompt(parsed.data);
    const abortController = new AbortController();
    const sse = new SseChannel(reply);
    reply.raw.on("close", () => abortController.abort());

    for await (const event of streamQuery(prompt, { abortController })) {
      sse.send(event.type, event);
    }
    sse.end();
  });
}
