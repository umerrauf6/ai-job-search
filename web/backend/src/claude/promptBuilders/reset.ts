export type ResetScope = "profile" | "documents" | "all";

// /reset .claude/commands/reset.md - structurally the same propose/commit
// shape as /apply (Step 1 preview -> Step 2 confirm -> Step 3 execute), so it
// reuses the same sessionStore flowId mechanism rather than a bespoke
// preview implementation. $ARGUMENTS here is just the scope keyword, which
// this backend constructs itself from a validated enum - not user free text,
// let alone third-party content - so there is no untrusted-data risk to
// design around the way there is for /apply's job posting.
export function buildResetPreviewPrompt(scope: ResetScope): string {
  return `/reset ${scope}`;
}

export const RESET_PREVIEW_STOP_APPEND = [
  "For this session: when running the /reset command, stop immediately after",
  "Step 1 (showing exactly what will be cleared). Do not ask the Step 2",
  "confirmation question conversationally and do not proceed to Step 3",
  "(execution) in this turn under any circumstances. A separate, later user",
  "message carrying an explicit RESET confirmation will instruct you to",
  "continue if approved - do not anticipate or assume that approval.",
].join(" ");

export function buildResetExecutePrompt(): string {
  return [
    "I have reviewed exactly what Step 1 listed and explicitly typed RESET to",
    "confirm, satisfying Step 2. Proceed directly with Step 3 (execute the",
    "reset for the scope already given above) and Step 4 (report what was",
    "cleared).",
  ].join(" ");
}
