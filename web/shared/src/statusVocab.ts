// Tracker CSV `status` column vocabulary (job_search_tracker.csv).
// Canonical spellings use underscores; legacy rows may still contain spaces.
// Always WRITE canonical, always ACCEPT legacy on read.
export const TRACKER_STATUSES = [
  "drafted",
  "applied",
  "interview",
  "offer",
  "hired",
  "rejected",
  "no_response",
  "offer_declined",
  "withdrawn",
] as const;

export type TrackerStatus = (typeof TRACKER_STATUSES)[number];

const LEGACY_TRACKER_STATUS_MAP: Record<string, TrackerStatus> = {
  "no response": "no_response",
  "offer declined": "offer_declined",
};

export function normalizeTrackerStatus(raw: string): TrackerStatus {
  const trimmed = raw.trim();
  if ((TRACKER_STATUSES as readonly string[]).includes(trimmed)) {
    return trimmed as TrackerStatus;
  }
  const legacy = LEGACY_TRACKER_STATUS_MAP[trimmed.toLowerCase()];
  if (legacy) return legacy;
  throw new Error(`Unknown tracker status: "${raw}"`);
}

// documents/applications/<slug>/outcome.md `Status:` field — a DISTINCT enum
// from the tracker CSV status above. Never conflate the two.
export const OUTCOME_STATUSES = [
  "in_progress",
  "hired",
  "offer_declined",
  "rejected",
  "no_response",
  "interview_only",
] as const;

export type OutcomeStatus = (typeof OUTCOME_STATUSES)[number];

// job_scraper/seen_jobs.json `status` field (distinct again — scrape/rank pipeline state).
export const SEEN_JOB_STATUSES = ["new", "skipped", "ranked", "expired"] as const;
export type SeenJobStatus = (typeof SEEN_JOB_STATUSES)[number];

export const RANK_VERDICTS = [
  "Strong Fit",
  "Good Fit",
  "Moderate Fit",
  "Weak Fit",
  "Poor Fit",
] as const;
export type RankVerdict = (typeof RANK_VERDICTS)[number];

export const GATE_VERDICTS = ["PASS", "FAIL", "FLAG"] as const;
export type GateVerdict = (typeof GATE_VERDICTS)[number];

// Derives the documents/applications/<company>_<role> folder-name slug per the
// canonical rule used by /apply, /outcome, /interview, /gmail-sync.
export function applicationSlug(company: string, role: string): string {
  const clean = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_|_$/g, "");
  return `${clean(company)}_${clean(role)}`;
}
