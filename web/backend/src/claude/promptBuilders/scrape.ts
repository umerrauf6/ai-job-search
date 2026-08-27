// /scrape is a skill (.claude/skills/job-scraper/SKILL.md), not a
// .claude/commands file, but it's triggered by the same slash-command text in
// both interactive and headless sessions — the SDK's system-init message
// enumerates slash_commands as an available session capability either way.
// Sending the literal command text (rather than re-deriving its multi-portal
// discovery/query-translation logic in TypeScript) keeps this route's
// behavior identical to running /scrape by hand, with zero drift risk if the
// skill file changes.
export function buildScrapePrompt(focus?: string): string {
  return focus ? `/scrape ${focus}` : "/scrape";
}
