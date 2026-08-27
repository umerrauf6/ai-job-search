export interface OutcomeParams {
  company: string;
  role?: string;
  whatHappened: string;
}

// /outcome .claude/commands/outcome.md - unlike /apply's job posting,
// everything here is the user's own first-person report about their own
// application (company/role they typed, what happened in their own words).
// There is no third-party adversarial content to keep separate from our own
// instructions, so - unlike apply.ts - this is safe to send as one message.
//
// Scoped down for this phase: Step 2b (the follow-up-drafting branch),
// the thank-you-note offer, and the application-form offer are all
// explicitly skipped. Each of those is a genuinely conversational
// draft-iterate-confirm loop in its own right (not a single form
// submission), and none of them send anything on their own even in the CLI -
// they are follow-up features for a later phase, not a security gap.
export function buildOutcomePrompt(params: OutcomeParams): string {
  const target = params.role ? `${params.company} ${params.role}` : params.company;
  return [
    `/outcome ${target}`,
    "",
    `Here is what happened, provided up front so you do not need to ask: ${params.whatHappened}`,
    "",
    "Proceed directly through Step 2 using this information rather than asking",
    "follow-up questions - if something is genuinely ambiguous, make the most",
    "reasonable reading and note the assumption in your final summary instead",
    "of stopping to ask. Skip the Step 2b follow-up-drafting branch, the",
    "thank-you-note offer, and the application-form offer entirely for this",
    "run - just record what happened (Steps 3-5) and report the result",
    "(Step 6).",
  ].join("\n");
}
