export interface RankParams {
  focus?: string;
  all?: boolean;
  top?: number;
}

// /rank .claude/commands/rank.md - fully autonomous through Step 4 (persist);
// its only interactive moment (Step 5, "want to apply to any of these?") is
// out of scope here by design - the web UI surfaces a separate Apply action
// instead of relying on that trailing chat prompt.
export function buildRankPrompt(params: RankParams): string {
  const args: string[] = [];
  if (params.focus) args.push(params.focus);
  if (params.all) args.push("--all");
  if (params.top) args.push(`--top ${params.top}`);
  return args.length > 0 ? `/rank ${args.join(" ")}` : "/rank";
}
