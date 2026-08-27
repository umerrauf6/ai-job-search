import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

// Read a file, tolerating "doesn't exist yet" (all data files here are created
// on first write by the CLI workflow — a fresh checkout has none of them).
export async function readFileOrNull(filePath: string): Promise<string | null> {
  try {
    return await readFile(filePath, "utf8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw err;
  }
}

// Atomic write: write to a sibling .tmp file, then rename over the target.
// `rename` is atomic on the same filesystem/volume, so readers never observe
// a partially-written file.
export async function writeFileAtomic(filePath: string, contents: string): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.tmp`;
  await writeFile(tmpPath, contents, "utf8");
  await rename(tmpPath, filePath);
}
