// /expand .claude/commands/expand.md - takes no $ARGUMENTS at all (it scans
// documents/, GitHub, and other profile URLs on its own), so there's no
// untrusted-content-in-the-same-message risk to design around either.
export function buildExpandProposePrompt(): string {
  return "/expand";
}

export const EXPAND_PROPOSE_STOP_APPEND = [
  "For this session: when running the /expand command, stop immediately after",
  "Step 4 (presenting the grouped competency summary and the all/review/skip",
  "question). Do not proceed to Step 5 (writing) in this turn under any",
  "circumstances. A separate, later user message will explicitly instruct you",
  "to continue if approved - do not anticipate or assume that approval.",
].join(" ");

// This phase only wires up the "all" choice from Step 4's three options
// (all/review/skip) - "review" is a genuinely different, per-group
// conversational walkthrough that belongs in a later phase alongside
// /setup's Path A, and "skip" needs no Claude call at all (the frontend
// simply never calls commit).
export function buildExpandCommitPrompt(): string {
  return [
    "I have reviewed the competency summary from your previous turn and choose",
    "'all' - add everything to my profile. Proceed with Step 5 (write all",
    "confirmed additions) and Step 6 (summary report).",
  ].join(" ");
}
