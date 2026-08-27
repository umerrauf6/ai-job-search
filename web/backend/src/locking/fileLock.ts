import lockfile from "proper-lockfile";

// Serializes read-modify-write access to a single on-disk file across concurrent
// web requests — a problem the CLI-only workflow never had (one sequential session).
// `proper-lockfile` uses an atomic mkdir-based lock next to `path` with stale-lock
// detection, so it's safe across process restarts too.
export async function withFileLock<T>(path: string, fn: () => Promise<T>): Promise<T> {
  const release = await lockfile.lock(path, {
    retries: { retries: 10, minTimeout: 50, maxTimeout: 500 },
    realpath: false, // path may not exist yet (first write)
  });
  try {
    return await fn();
  } finally {
    await release();
  }
}
