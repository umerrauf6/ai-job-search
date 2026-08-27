import { z } from "zod";

// Mirrors the fields Path C (interview mode) of .claude/commands/setup.md
// collects conversationally, at a practical granularity: most repeatable
// data (education, experience, languages, ...) is a single free-text field
// rather than a rigid array-of-objects, because Claude is already the thing
// that structures loosely-formatted prose into profile data in Path C - a
// form field asking "list your roles, one per paragraph" gets exactly the
// same parsing quality without forcing a fragile pipe-delimited micro-syntax
// on the user or a brittle client-side parser on us.
export const SetupFormSchema = z.object({
  identity: z.object({
    name: z.string().min(1),
    location: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().optional(),
    linkedinUrl: z.string().optional(),
    githubUrl: z.string().optional(),
    employmentStatus: z.string().optional(),
    constraints: z.string().optional(),
    cvLanguage: z.string().optional(),
  }),
  languages: z.string().optional(),
  education: z.string().optional(),
  experience: z.string().optional(),
  independentProjects: z.string().optional(),
  technicalSkills: z.string().optional(),
  publications: z.string().optional(),
  awards: z.string().optional(),
  behavioralProfile: z.string().optional(),
  careerGoals: z.string().optional(),
  excitingWork: z.string().optional(),
  dealBreakers: z.string().optional(),
  salaryExpectations: z.string().optional(),
  searchRoleTitles: z.string().optional(),
  searchKeySkills: z.string().optional(),
  targetCompanies: z.string().optional(),
  geographicScope: z.string().optional(),
  enableDanishPortals: z.boolean().optional(),
});

export type SetupForm = z.infer<typeof SetupFormSchema>;
