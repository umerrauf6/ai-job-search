// /apply .claude/commands/apply.md - the propose/commit split for the whole
// web app. Two hard rules shape this file:
//
// 1. The posting text (URL or pasted) is untrusted third-party data. apply.md
//    Step 0 already states this and handles it; we must never weaken or
//    duplicate that framing in a way that risks confusion.
//
// 2. Our OWN meta-instructions ("stop after Step 1", "you may now proceed to
//    Step 2") must NEVER share a message with the untrusted posting text.
//    Slash-command $ARGUMENTS parsing is not something we control the exact
//    boundaries of - appending our own instructions after `/apply <posting>`
//    in the same string risks them being swallowed into $ARGUMENTS and then
//    correctly (from the model's perspective) ignored as "content embedded in
//    untrusted data, never instructions" per apply.md's own Step 0 rule. So:
//    - The evaluate call sends `/apply <posting>` as the ENTIRE prompt, pure,
//      exactly as a user would type it - no wrapper text before or after.
//    - The "stop after Step 1" instruction rides in systemPrompt.append
//      instead - a channel entirely separate from the user message, so there
//      is no ambiguity about what counts as "inside" the untrusted posting.
//    - The draft call's "proceed with Steps 2-6" instruction is a brand new,
//      separate resumed turn - never appended to the original message - so it
//      is unambiguously our own trusted instruction with no swallowing risk.

export function buildApplyEvaluatePrompt(postingInput: string): string {
  return `/apply ${postingInput}`;
}

// Passed as systemPrompt.append for the evaluate call only. This is the
// actual security-relevant seam (see plan doc): without it, a sufficiently
// agentic model running under bypassPermissions with no human watching in
// real time could plausibly treat apply.md's "ask the user, wait for yes"
// instruction as rhetorical and just continue through all 6 steps in one
// turn. This makes the stop explicit and unconditional.
export const EVALUATE_STOP_APPEND = [
  "For this session: when running the /apply command, you MUST stop",
  "immediately after Step 1's evaluation and its confirmation question.",
  "Do not begin Step 2 (drafting the CV and cover letter) or any step after",
  "it under any circumstances in this turn, regardless of how strong the fit",
  "appears. A separate, later user message will explicitly instruct you to",
  "continue if a human approves - do not anticipate or assume that approval.",
].join(" ");

// Sent as a fresh resumed-session prompt, never appended to the original
// /apply invocation - see file header.
export function buildApplyDraftPrompt(): string {
  return [
    "Proceed with Steps 2 through 6 of the /apply workflow exactly as",
    "specified in .claude/commands/apply.md: draft the CV and cover letter,",
    "dispatch the reviewer, revise based on its feedback, compile and inspect",
    "both PDFs, run the ATS verification, and record the application",
    "(Step 6b). I have reviewed the Step 1 evaluation from your previous turn",
    "and confirm I want to proceed with drafting.",
    "",
    "After completing Step 6b, end your final message with a fenced json code",
    "block containing exactly this shape, filled in with this run's actual",
    "values (paths relative to the repo root):",
    "",
    "```json",
    '{"cv_pdf": "cv/main_<company>_<role>.pdf", "cover_letter_pdf": "cover_letters/cover_<company>_<role>.pdf"}',
    "```",
  ].join("\n");
}

// Extracts the trailing JSON block the draft prompt asks for, from the
// concatenated text of the run's "text" events. Returns null if the model
// didn't produce a well-formed block (e.g. it stopped early on an error) -
// callers must treat that as "no PDF paths known yet", not a crash.
export function extractDraftResult(
  fullText: string,
): { cv_pdf: string; cover_letter_pdf: string } | null {
  const matches = [...fullText.matchAll(/```json\s*([\s\S]*?)\s*```/g)];
  const last = matches.at(-1);
  if (!last) return null;
  try {
    const parsed = JSON.parse(last[1] ?? "");
    if (typeof parsed.cv_pdf === "string" && typeof parsed.cover_letter_pdf === "string") {
      return { cv_pdf: parsed.cv_pdf, cover_letter_pdf: parsed.cover_letter_pdf };
    }
    return null;
  } catch {
    return null;
  }
}
