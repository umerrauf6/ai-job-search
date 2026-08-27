import { useEffect, useState } from "react";
import { usePostSse } from "../lib/useSse.js";
import ProgressLog from "../components/ProgressLog.js";

type Scope = "profile" | "documents" | "all";

export default function Reset() {
  const [scope, setScope] = useState<Scope>("profile");
  const [flowId, setFlowId] = useState<string | null>(null);
  const [confirmText, setConfirmText] = useState("");
  const preview = usePostSse();
  const execute = usePostSse();

  useEffect(() => {
    if (preview.status !== "done") return;
    const flowEvent = preview.events.find((e) => e.event === "flow");
    const data = flowEvent?.data as { flowId?: string } | undefined;
    setFlowId(data?.flowId ?? null);
  }, [preview.status, preview.events]);

  function handlePreview() {
    setFlowId(null);
    setConfirmText("");
    preview.start("/api/reset/preview", { scope });
  }

  function handleExecute() {
    if (!flowId) return;
    execute.start(`/api/reset/${flowId}/execute`, { confirmText });
  }

  const running = preview.status === "running" || execute.status === "running";
  const previewText = preview.events
    .filter((e) => e.event === "text")
    .map((e) => (e.data as { text: string }).text)
    .join("\n\n");

  return (
    <div>
      <h2>Reset Profile Data</h2>
      <div className="card" style={{ borderColor: "#f87171" }}>
        <strong>This is destructive.</strong> Nothing is deleted until you explicitly type{" "}
        <code>RESET</code> below, after reviewing exactly what will be cleared.
      </div>

      <div className="card">
        <label style={{ display: "block", marginBottom: "0.75rem", fontSize: "0.9rem" }}>
          <div style={{ marginBottom: "0.3rem" }}>What to reset</div>
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value as Scope)}
            disabled={running}
            style={{
              padding: "0.5rem 0.65rem",
              borderRadius: "6px",
              border: "1px solid var(--border)",
              background: "#0d0f13",
              color: "var(--text)",
            }}
          >
            <option value="profile">profile — clears candidate data from skill files</option>
            <option value="documents">documents — deletes files in documents/</option>
            <option value="all">all — both</option>
          </select>
        </label>
        <button onClick={handlePreview} disabled={running}>
          {preview.status === "running" ? "Loading preview…" : "Show What Will Be Cleared"}
        </button>
      </div>

      {preview.status !== "idle" && (
        <div className="card">
          <ProgressLog events={preview.events.filter((e) => e.event !== "text")} />
          {previewText && (
            <div className="log-panel" style={{ whiteSpace: "pre-wrap", fontFamily: "inherit" }}>
              {previewText}
            </div>
          )}
          {preview.error && <div className="error-text">{preview.error}</div>}
        </div>
      )}

      {flowId && (
        <div className="card">
          <p>
            Type <code>RESET</code> (all caps) to confirm. Anything else does nothing.
          </p>
          <input
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            disabled={running}
            style={{
              padding: "0.5rem 0.65rem",
              borderRadius: "6px",
              border: "1px solid var(--border)",
              background: "#0d0f13",
              color: "var(--text)",
              marginBottom: "0.75rem",
              width: "200px",
            }}
          />
          <div>
            <button onClick={handleExecute} disabled={running || confirmText !== "RESET"}>
              {execute.status === "running" ? "Resetting…" : "Confirm Reset"}
            </button>
          </div>
        </div>
      )}

      {execute.status !== "idle" && (
        <div className="card">
          <ProgressLog events={execute.events} />
          {execute.error && <div className="error-text">{execute.error}</div>}
        </div>
      )}
    </div>
  );
}
