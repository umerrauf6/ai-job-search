import { z } from "zod";
import { OUTCOME_STATUSES } from "../statusVocab.js";

// documents/applications/<company>_<role>/outcome.md — parsed representation.
export const OutcomeRecordSchema = z.object({
  status: z.enum(OUTCOME_STATUSES),
  dateResolved: z.string().nullable().optional(),
  interviewStages: z.array(z.object({ label: z.string(), completed: z.boolean() })).optional(),
  notes: z.array(z.string()).default([]),
});

export type OutcomeRecord = z.infer<typeof OutcomeRecordSchema>;

// company_research/<normalized-company>.json
export const CompanyResearchSourceSchema = z.object({
  url: z.string().optional(),
  notes: z.string().optional(),
});

export const CompanyResearchCacheSchema = z.object({
  company: z.string(),
  fetched_date: z.string(),
  sources: z.object({
    website: CompanyResearchSourceSchema.optional(),
    reviews: CompanyResearchSourceSchema.optional(),
    linkedin: CompanyResearchSourceSchema.optional(),
    media: CompanyResearchSourceSchema.optional(),
  }),
  network_contacts_note: z.string().optional(),
});

export type CompanyResearchCache = z.infer<typeof CompanyResearchCacheSchema>;
