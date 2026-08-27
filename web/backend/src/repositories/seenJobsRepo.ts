import path from "node:path";
import { SeenJobsFileSchema, type SeenJobsFile } from "@ai-job-search/shared";
import { readFileOrNull, writeFileAtomic } from "./atomicFile.js";
import { withFileLock } from "../locking/fileLock.js";

export function seenJobsPath(repoRoot: string): string {
  return path.join(repoRoot, "job_scraper", "seen_jobs.json");
}

const EMPTY: SeenJobsFile = { seen: {} };

// Missing file (no /scrape run yet) -> empty pool, not an error.
export async function readSeenJobs(repoRoot: string): Promise<SeenJobsFile> {
  const raw = await readFileOrNull(seenJobsPath(repoRoot));
  if (raw === null || raw.trim() === "") return EMPTY;
  const parsed = SeenJobsFileSchema.safeParse(JSON.parse(raw));
  if (!parsed.success) {
    throw new Error(`job_scraper/seen_jobs.json failed schema validation: ${parsed.error.message}`);
  }
  return parsed.data;
}

export async function withSeenJobs<T>(
  repoRoot: string,
  fn: (file: SeenJobsFile) => Promise<{ file: SeenJobsFile; result: T }>,
): Promise<T> {
  const filePath = seenJobsPath(repoRoot);
  return withFileLock(filePath, async () => {
    const current = await readSeenJobs(repoRoot);
    const { file, result } = await fn(current);
    await writeFileAtomic(filePath, JSON.stringify(file, null, 2));
    return result;
  });
}
