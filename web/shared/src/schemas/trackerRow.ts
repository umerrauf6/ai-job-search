import { z } from "zod";
import { TRACKER_STATUSES } from "../statusVocab.js";

// Mirrors job_search_tracker.csv's header exactly (column order matters for
// the on-disk file — never reorder when writing):
// date,company,sector,role,role_type,channel,status,contact_person,fit_rating,
// notes,cv_file,cover_letter_file,source,deadline
export const TrackerRowSchema = z.object({
  date: z.string(),
  company: z.string(),
  sector: z.string().default(""),
  role: z.string(),
  role_type: z.string().default(""),
  channel: z.string().default(""),
  status: z.enum(TRACKER_STATUSES),
  contact_person: z.string().default(""),
  fit_rating: z.string().default(""), // bare 0-100 number as text; "" allowed
  notes: z.string().default(""),
  cv_file: z.string().default(""),
  cover_letter_file: z.string().default(""),
  source: z.string().default(""),
  deadline: z.string().default(""),
});

export type TrackerRow = z.infer<typeof TrackerRowSchema>;

export const TRACKER_CSV_COLUMNS = [
  "date",
  "company",
  "sector",
  "role",
  "role_type",
  "channel",
  "status",
  "contact_person",
  "fit_rating",
  "notes",
  "cv_file",
  "cover_letter_file",
  "source",
  "deadline",
] as const satisfies readonly (keyof TrackerRow)[];
