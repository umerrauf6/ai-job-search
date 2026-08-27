import { query, type Options, type SDKMessage } from "@anthropic-ai/claude-agent-sdk";
import { loadConfig } from "../config.js";

// A simplified projection of SDKMessage for the web UI's live-progress views.
// The SDK's own message shapes carry far more detail than a browser needs;
// this keeps the SSE wire format small and stable across SDK versions.
export type StreamEvent =
  | { type: "system_init"; tools: string[]; model: string; skills: string[] }
  | { type: "text"; text: string }
  | { type: "thinking"; text: string }
  | { type: "tool_use"; id: string; name: string; input: unknown }
  | { type: "tool_result"; toolUseId: string; content: unknown; isError: boolean }
  | { type: "result"; isError: boolean; resultText: string; sessionId: string }
  | { type: "error"; message: string };

export interface RunResult {
  sessionId: string;
  resultText: string;
  isError: boolean;
}

// Every headless invocation runs with the full Claude Code system prompt and
// project settings (CLAUDE.md, .claude/settings.json, .claude/commands,
// .claude/skills) loaded exactly as a terminal `claude` session would load
// them — cwd is the repo root, settingSources is left at its default (all
// sources). This is what makes "follow .claude/commands/apply.md Steps 0-1"
// style prompts work: the command/skill files ARE the implementation here,
// not reimplemented logic.
//
// permissionMode: 'bypassPermissions' is deliberate for the routes that use
// this client so far (scrape/rank/html-report) — the plan classifies these as
// autonomous and non-destructive (they only touch job_scraper/seen_jobs.json
// and reports/). There is no human at a terminal to approve prompts in a
// headless server process, so routes in the propose/commit tier (apply,
// gmail-sync, expand — added in later phases) MUST override this with a
// tighter canUseTool/permissionMode before they're wired up, since those
// touch the tracker, generate/send documents, and are the routes where the
// human-approval gate is the actual security control (see plan doc).
function baseOptions(overrides?: Partial<Options>): Options {
  const { repoRoot } = loadConfig();
  // `env` is deliberately left unset: the SDK inherits process.env by default
  // (ANTHROPIC_API_KEY, PATH, HOME, ...). Setting `env` explicitly REPLACES
  // rather than merges with process.env, which would strip PATH/HOME and
  // break the subprocess's own ability to spawn bun/python/lualatex.
  return {
    cwd: repoRoot,
    systemPrompt: { type: "preset", preset: "claude_code" },
    permissionMode: "bypassPermissions",
    allowDangerouslySkipPermissions: true,
    ...overrides,
  };
}

function toStreamEvent(message: SDKMessage): StreamEvent | null {
  switch (message.type) {
    case "system": {
      if (message.subtype !== "init") return null;
      return { type: "system_init", tools: message.tools, model: message.model, skills: message.skills };
    }
    case "assistant": {
      const blocks = message.message.content;
      // One SDKAssistantMessage typically carries a single block; fold all
      // blocks defensively in case a future SDK version batches them.
      for (const block of blocks) {
        if (block.type === "text") return { type: "text", text: block.text };
        if (block.type === "thinking") return { type: "thinking", text: block.thinking };
        if (block.type === "tool_use") {
          return { type: "tool_use", id: block.id, name: block.name, input: block.input };
        }
      }
      return null;
    }
    case "user": {
      // Tool results ride back in as a user message with tool_result content blocks.
      const content = message.message.content;
      if (Array.isArray(content)) {
        for (const block of content) {
          if (block.type === "tool_result") {
            return {
              type: "tool_result",
              toolUseId: block.tool_use_id,
              content: block.content,
              isError: Boolean(block.is_error),
            };
          }
        }
      }
      return null;
    }
    case "result": {
      const isError = message.is_error;
      const resultText = message.subtype === "success" ? message.result : "";
      return { type: "result", isError, resultText, sessionId: message.session_id };
    }
    default:
      return null;
  }
}

// Streams simplified events for an SSE route. Callers should treat this as
// the primary interface for the "autonomous, streamed" route tier.
export async function* streamQuery(
  prompt: string,
  overrides?: Partial<Options>,
): AsyncGenerator<StreamEvent> {
  const q = query({ prompt, options: baseOptions(overrides) });
  try {
    for await (const message of q) {
      const event = toStreamEvent(message);
      if (event) yield event;
    }
  } catch (err) {
    yield { type: "error", message: err instanceof Error ? err.message : String(err) };
  }
}

// Runs a query to completion and returns just the final result — for routes
// that don't need live progress (e.g. the propose step of a propose/commit
// flow, where the UI only needs the finished JSON, not a progress stream).
export async function runToCompletion(
  prompt: string,
  overrides?: Partial<Options>,
): Promise<RunResult> {
  let sessionId = "";
  let resultText = "";
  let isError = false;

  const q = query({ prompt, options: baseOptions(overrides) });
  for await (const message of q) {
    if (message.type === "result") {
      sessionId = message.session_id;
      isError = message.is_error;
      resultText = message.subtype === "success" ? message.result : "";
    }
  }

  if (!sessionId) {
    throw new Error("Agent SDK query produced no result message (process may have crashed on startup)");
  }
  return { sessionId, resultText, isError };
}

// Resumes a previous session with a follow-up prompt — the propose/commit
// seam's actual mechanism (see plan doc: call 1 returns a flowId mapped to a
// sessionId server-side; call 2 resumes it rather than re-supplying context).
export async function* resumeStreamQuery(
  sessionId: string,
  prompt: string,
  overrides?: Partial<Options>,
): AsyncGenerator<StreamEvent> {
  yield* streamQuery(prompt, { ...overrides, resume: sessionId });
}
