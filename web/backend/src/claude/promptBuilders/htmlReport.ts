export interface HtmlReportParams {
  outputPath?: string; // relative to repo root, e.g. "reports/application-dashboard.html"
}

// /html-report .claude/commands/html-report.md - zero interactivity, zero
// subagents, deterministic. `--open` (opens a local browser) is intentionally
// never passed here - meaningless from a headless server process.
export function buildHtmlReportPrompt(params: HtmlReportParams): string {
  return params.outputPath ? `/html-report ${params.outputPath}` : "/html-report";
}
