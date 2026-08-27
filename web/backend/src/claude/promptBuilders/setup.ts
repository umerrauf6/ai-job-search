import type { SetupForm } from "@ai-job-search/shared";

// /setup .claude/commands/setup.md - this phase implements Path B/C's Step 3
// (file generation) driven by a web form instead of Path C's conversational
// Q&A. Path A (read the documents/ folder, cross-reference, per-conflict
// resolution) is NOT implemented here - it's a genuinely different,
// substantially richer wizard (multiple confirm gates, conflict resolution
// UI) that belongs in a later phase; this route always drives the
// interview-mode path.
//
// All of this is the user's own first-person information about themselves,
// typed into their own form - not third-party content - so, like outcome.ts
// and unlike apply.ts, there's no untrusted-data separation to design around.
export function buildSetupPrompt(form: SetupForm): string {
  const lines: string[] = [];
  lines.push(
    "Run /setup Path C (interview mode) Step 3 (generate/update profile files),",
    "but skip the conversational Q&A entirely: all the information Path C would",
    "normally collect turn-by-turn has already been gathered via a web form and",
    "is provided in full below. Do not ask follow-up questions for anything left",
    "blank - proceed straight to writing the files using only what is provided,",
    "and note any significant gaps in your final summary instead of asking about",
    "them. Skip Step 0's path-selection prompt and the public-fork privacy",
    "warning (the web app already surfaced that separately, outside this call).",
    "",
    "## Identity",
    `Name: ${form.identity.name}`,
  );
  if (form.identity.location) lines.push(`Location: ${form.identity.location}`);
  if (form.identity.phone) lines.push(`Phone: ${form.identity.phone}`);
  if (form.identity.email) lines.push(`Email: ${form.identity.email}`);
  if (form.identity.linkedinUrl) lines.push(`LinkedIn: ${form.identity.linkedinUrl}`);
  if (form.identity.githubUrl) lines.push(`GitHub: ${form.identity.githubUrl}`);
  if (form.identity.employmentStatus) lines.push(`Employment status: ${form.identity.employmentStatus}`);
  if (form.identity.constraints) lines.push(`Commute/location constraints: ${form.identity.constraints}`);
  lines.push(`CV language: ${form.identity.cvLanguage || "English (default)"}`);

  const section = (title: string, body: string | undefined) => {
    lines.push("", `## ${title}`, body?.trim() || "(not provided)");
  };

  section("Languages (language and proficiency level for each)", form.languages);
  section("Education", form.education);
  section("Professional Experience", form.experience);
  section("Independent Projects", form.independentProjects);
  section("Technical Skills", form.technicalSkills);
  section("Publications", form.publications);
  section("Awards", form.awards);
  section("Behavioral Profile (assessment results, or self-described work style)", form.behavioralProfile);
  section("Career Goals", form.careerGoals);
  section("What Excites Me About Future Work", form.excitingWork);
  section("Deal-breakers / Must-haves", form.dealBreakers);
  section("Salary Expectations (optional)", form.salaryExpectations);
  section("Job Search - Role Titles to Search For", form.searchRoleTitles);
  section("Job Search - Key Skills as Search Terms", form.searchKeySkills);
  section("Job Search - Target Companies (optional)", form.targetCompanies);
  section("Job Search - Geographic Scope / Commute", form.geographicScope);
  lines.push(
    "",
    "## Job Portals",
    form.enableDanishPortals
      ? "Enable the four Danish portal skills (set enabled: true in each SKILL.md frontmatter)."
      : "Leave the Danish portal skills disabled (their default). Keep linkedin-search and freehire-search enabled (their default).",
  );

  return lines.join("\n");
}
