export interface InterviewPrepParams {
  company: string;
  role?: string;
  stage: string;
  date?: string;
  format?: string;
  interviewers?: string;
}

// /interview .claude/commands/interview.md - like /outcome, everything here
// is the user's own first-person input about their own scheduled interview,
// not third-party content, so no untrusted-data separation is needed.
export function buildInterviewPrepPrompt(params: InterviewPrepParams): string {
  const target = params.role ? `${params.company} ${params.role}` : params.company;
  const lines = [
    `/interview ${target}`,
    "",
    "Interview details, provided up front so you do not need to ask Step 1.3's questions:",
    `Stage: ${params.stage}`,
  ];
  if (params.date) lines.push(`Date: ${params.date}`);
  if (params.format) lines.push(`Format: ${params.format}`);
  if (params.interviewers) lines.push(`Interviewer(s): ${params.interviewers}`);
  lines.push(
    "",
    "Build the Step 3 prep pack now. Stop after presenting it - do not ask about",
    "a mock interview (Step 4) conversationally; a separate follow-up message",
    "will start the roleplay if I want one.",
  );
  return lines.join("\n");
}

// Both roleplay prompts resume the SAME session the prep pack was built in
// (see interview.routes.ts) - Step 4 explicitly runs "in this conversation"
// so the mock interview has the prep pack, STAR examples, and company
// research already in context, not a fresh session with none of that.
export function buildRoleplayStartPrompt(): string {
  return [
    "Start the mock interview (Step 4) now, following the Roleplay Guidelines in",
    "07-interview-prep.md exactly: begin with a single easy warm-up question",
    "only - do not ask more than one question yet, and do not give feedback yet",
    "since I have not answered anything. Wait for my answer before continuing.",
  ].join(" ");
}

// The user's own spoken/typed interview answer - trusted first-person input,
// passed through as-is.
export function buildRoleplayTurnPrompt(userMessage: string): string {
  return userMessage;
}
