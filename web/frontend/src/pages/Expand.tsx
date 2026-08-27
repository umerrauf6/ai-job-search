import { useEffect, useState } from "react";
import { usePostSse } from "../lib/useSse.js";
import ProgressLog from "../components/ProgressLog.js";

export default function Expand() {
  const [flowId, setFlowId] = useState<string | null>(null);
  const [skipped, setSkipped] = useState(false);
  const propose = usePostSse();
  const commit = usePostSse();

  useEffect(() => {
    if (propose.status !== "done") return;
    const flowEvent = propose.events.find((e) => e.event === "flow");
    const data = flowEvent?.data as { flowId?: string } | undefined;
    setFlowId(data?.flowId ?? null);
  }, [propose.status, propose.events]);

  function handlePropose() {
    setFlowId(null);
    setSkipped(false);
    propose.start("/api/expand/propose", {});
  }

  function handleCommit() {
    if (!flowId) return;
    commit.start(`/api/expand/${flowId}/commit`, {});
  }

  const running = propose.status === "running" || commit.status === "running";
  const summaryText = propose.events
    .filter((e) => e.event === "text")
    .map((e) => (e.data as { text: string }).text)
    .join("\n\n");

  return (
    <div>
      <h2>Expand Profile</h2>
      <div className="card">
        <p>
          Scans <code>documents/</code>, your GitHub profile, and any other URLs in your candidate
          profile for competency signals not yet captured — courses, certifications, project tools,
          reference-letter language. Additive only; nothing existing is ever modified.
        </p>
        <button onClick={handlePropose} disabled={running}>
          {propose.status === "running" ? "Scanning…" : "Scan for New Competencies"}
        </button>
      </div>

      {propose.status !== "idle" && (
        <div className="card">
          <ProgressLog events={propose.events.filter((e) => e.event !== "text")} />
          {summaryText && (
            <div className="log-panel" style={{ whiteSpace: "pre-wrap", fontFamily: "inherit" }}>
              {summaryText}
            </div>
          )}
          {propose.error && <div className="error-text">{propose.error}</div>}
        </div>
      )}

      {flowId && !skipped && commit.status === "idle" && (
        <div className="card">
          <p>Review the summary above, then choose how to proceed.</p>
          <div className="toolbar">
            <button onClick={handleCommit} disabled={running}>
              Add Everything to Profile
            </button>
            <button onClick={() => setSkipped(true)} disabled={running}>
              Skip — Don't Write Anything
            </button>
          </div>
          <div className="empty-state" style={{ marginTop: "0.5rem" }}>
            Reviewing/accepting individual groups one at a time isn't available yet — it's all or
            nothing for now.
          </div>
        </div>
      )}

      {skipped && <div className="card">Nothing was written.</div>}

      {commit.status !== "idle" && (
        <div className="card">
          <ProgressLog events={commit.events} />
          {commit.error && <div className="error-text">{commit.error}</div>}
        </div>
      )}
    </div>
  );
}
