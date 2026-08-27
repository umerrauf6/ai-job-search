import type { SseEvent } from "../lib/useSse.js";

function renderLine(e: SseEvent, i: number) {
  const d = e.data as Record<string, unknown>;
  switch (e.event) {
    case "system_init":
      return (
        <div key={i} className="log-line log-muted">
          started (model: {String(d.model)})
        </div>
      );
    case "text":
      return (
        <div key={i} className="log-line">
          {String(d.text)}
        </div>
      );
    case "thinking":
      return (
        <div key={i} className="log-line log-muted">
          thinking…
        </div>
      );
    case "tool_use":
      return (
        <div key={i} className="log-line log-tool">
          → {String(d.name)}
        </div>
      );
    case "tool_result":
      return d.isError ? (
        <div key={i} className="log-line log-error">
          tool error: {JSON.stringify(d.content)}
        </div>
      ) : null;
    case "result":
      return (
        <div key={i} className={d.isError ? "log-line log-error" : "log-line log-muted"}>
          {d.isError ? "failed" : "done"}
        </div>
      );
    case "error":
      return (
        <div key={i} className="log-line log-error">
          {String(d.message)}
        </div>
      );
    case "done":
      return null; // route-specific terminal event, handled by the caller
    default:
      return null;
  }
}

export default function ProgressLog({ events }: { events: SseEvent[] }) {
  if (events.length === 0) return null;
  return <div className="log-panel">{events.map(renderLine)}</div>;
}
