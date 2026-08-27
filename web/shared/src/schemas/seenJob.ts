import { z } from "zod";
import { GATE_VERDICTS, RANK_VERDICTS, SEEN_JOB_STATUSES } from "../statusVocab.js";

// One entry under job_scraper/seen_jobs.json's top-level "seen" map.
// Base fields are written by /scrape; rank_* / *_gate fields are added
// additively by /rank. `location` (bare string) is a legacy field some older
// entries carry instead of `location_verdict` — readers must accept both.
export const SeenJobSchema = z.object({
  title: z.string(),
  company: z.string(),
  url: z.string(),
  first_seen: z.string(),
  deadline: z.string().nullable().optional(),
  fit: z.enum(["high", "medium", "low"]).optional(),
  status: z.enum(SEEN_JOB_STATUSES).default("new"),
  portal: z.string().optional(),
  source: z.enum(["cli", "websearch"]).optional(),

  // /rank additions
  rank_score: z.number().min(0).max(100).optional(),
  rank_verdict: z.enum(RANK_VERDICTS).optional(),
  rank_date: z.string().optional(),
  location_verdict: z.enum(GATE_VERDICTS).optional(),
  location: z.string().optional(), // legacy alias for location_verdict
  language_gate: z.enum(GATE_VERDICTS).optional(),
  language_note: z.string().optional(),
  strengths: z.array(z.string()).optional(),
  gaps: z.array(z.string()).optional(),
});

export type SeenJob = z.infer<typeof SeenJobSchema>;

export const SeenJobsFileSchema = z.object({
  seen: z.record(z.string(), SeenJobSchema),
});

export type SeenJobsFile = z.infer<typeof SeenJobsFileSchema>;
