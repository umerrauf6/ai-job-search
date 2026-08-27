import path from "node:path";
import { parse } from "csv-parse/sync";
import { stringify } from "csv-stringify/sync";
import {
  TRACKER_CSV_COLUMNS,
  normalizeTrackerStatus,
  type TrackerRow,
} from "@ai-job-search/shared";
import { readFileOrNull, writeFileAtomic } from "./atomicFile.js";
import { withFileLock } from "../locking/fileLock.js";

export function trackerPath(repoRoot: string): string {
  return path.join(repoRoot, "job_search_tracker.csv");
}

// Reads all rows. Missing file (fresh checkout, nothing tracked yet) -> empty array,
// matching the CLI workflow's own "created on first /apply" behavior.
export async function readTrackerRows(repoRoot: string): Promise<TrackerRow[]> {
  const filePath = trackerPath(repoRoot);
  const raw = await readFileOrNull(filePath);
  if (raw === null || raw.trim() === "") return [];

  const records: Record<string, string>[] = parse(raw, {
    columns: true,
    skip_empty_lines: true,
  });

  return records.map((r) => ({
    date: r.date ?? "",
    company: r.company ?? "",
    sector: r.sector ?? "",
    role: r.role ?? "",
    role_type: r.role_type ?? "",
    channel: r.channel ?? "",
    status: normalizeTrackerStatus(r.status ?? ""),
    contact_person: r.contact_person ?? "",
    fit_rating: r.fit_rating ?? "",
    notes: r.notes ?? "",
    cv_file: r.cv_file ?? "",
    cover_letter_file: r.cover_letter_file ?? "",
    source: r.source ?? "",
    deadline: r.deadline ?? "",
  }));
}

function serializeRows(rows: TrackerRow[]): string {
  return stringify(rows, { header: true, columns: TRACKER_CSV_COLUMNS as unknown as string[] });
}

// Read-modify-write under a file lock, atomic rename on write. Every future
// writer (outcome, apply's tracker append, gmail-sync) should route through
// this rather than touching the CSV directly.
export async function withTrackerRows<T>(
  repoRoot: string,
  fn: (rows: TrackerRow[]) => Promise<{ rows: TrackerRow[]; result: T }>,
): Promise<T> {
  const filePath = trackerPath(repoRoot);
  return withFileLock(filePath, async () => {
    const current = await readTrackerRows(repoRoot);
    const { rows, result } = await fn(current);
    await writeFileAtomic(filePath, serializeRows(rows));
    return result;
  });
}
