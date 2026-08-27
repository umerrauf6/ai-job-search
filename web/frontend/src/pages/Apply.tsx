import { useEffect, useState } from "react";
import { usePostSse } from "../lib/useSse.js";
import ProgressLog from "../components/ProgressLog.js";

interface DraftFiles {
  cv_pdf: string;
  cover_letter_pdf: string;
}

export default function Apply() {
  const [posting, setPosting] = useState("");
  const [flowId, setFlowId] = useState<string | null>(null);
  const [evaluateFailed, setEvaluateFailed] = useState(false);
  const [draftFiles, setDraftFiles] = useState<DraftFiles | null>(null);
  const [draftFailed, setDraftFailed] = useState(false);
  const [draftFilesUnknown, setDraftFilesUnknown] = useState(false);

  const evaluate = usePostSse();
  const draft = usePostSse();

  useEffect(() => {
    if (evaluate.status !== "done") return;
    const flowEvent = evaluate.events.find((e) => e.event === "flow");
    const data = flowEvent?.data as { flowId?: string; failed?: boolean } | undefined;
    if (data?.flowId) {
      setFlowId(data.flowId);
      setEvaluateFailed(false);
    } else {
      setEvaluateFailed(true);
    }
  }, [evaluate.status, evaluate.events]);

  useEffect(() => {
    if (draft.status !== "done") return;
    const doneEvent = draft.events.find((e) => e.event === "done");
    const data = doneEvent?.data as
      | { cv_pdf?: string; cover_letter_pdf?: string; failed?: boolean; filesUnknown?: boolean }
      | undefined;
    if (data?.cv_pdf && data?.cover_letter_pdf) {
      setDraftFiles({ cv_pdf: data.cv_pdf, cover_letter_pdf: data.cover_letter_pdf });
    }
    setDraftFailed(Boolean(data?.failed));
    setDraftFilesUnknown(Boolean(data?.filesUnknown));
  }, [draft.status, draft.events]);

  function handleEvaluate() {
    setFlowId(null);
    setEvaluateFailed(false);
    setDraftFiles(null);
    setDraftFailed(false);
    setDraftFilesUnknown(false);
    evaluate.start("/api/apply/evaluate", { posting });
  }

  function handleDraft() {
    if (!flowId) return;
    draft.start(`/api/apply/${flowId}/draft`, {});
  }

  // The final "text" event of the evaluate run carries the actual Step 1
  // evaluation prose (skills/experience/behavioral match, score, the
  // "should I proceed?" question) - that's what a human reads to decide
  // whether to click Draft.
  const evaluationText = evaluate.events
    .filter((e) => e.event === "text")
    .map((e) => (e.data as { text: string }).text)
    .join("\n\n");

  const running = evaluate.status === "running" || draft.status === "running";

  return (
    <div>
      <h2>Apply to a Job</h2>
      <div className="card">
        <textarea
          value={posting}
          onChange={(e) => setPosting(e.target.value)}
          placeholder="Paste the job posting URL or full text here..."
          rows={8}
          disabled={running}
          style={{
            width: "100%",
            padding: "0.6rem 0.75rem",
            borderRadius: "6px",
            border: "1px solid var(--border)",
            background: "#0d0f13",
            color: "var(--text)",
            fontFamily: "inherit",
            marginBottom: "0.75rem",
            resize: "vertical",
          }}
        />
        <button onClick={handleEvaluate} disabled={running || posting.trim().length === 0}>
          {evaluate.status === "running" ? "Evaluating…" : "Evaluate Fit"}
        </button>
      </div>

      {evaluate.status !== "idle" && (
        <div className="card">
          <h3>Step 1: Evaluation</h3>
          <ProgressLog events={evaluate.events.filter((e) => e.event !== "text")} />
          {evaluationText && (
            <div className="log-panel" style={{ whiteSpace: "pre-wrap", fontFamily: "inherit" }}>
              {evaluationText}
            </div>
          )}
          {evaluate.error && <div className="error-text">{evaluate.error}</div>}
          {evaluateFailed && evaluate.status === "done" && (
            <div className="error-text">
              Evaluation did not complete successfully — see the log above. Nothing was drafted.
            </div>
          )}
        </div>
      )}

      {flowId && !draftFiles && (
        <div className="card">
          <p>Review the evaluation above. If it looks right, proceed to drafting.</p>
          <button onClick={handleDraft} disabled={running}>
            {draft.status === "running" ? "Drafting…" : "Draft CV & Cover Letter"}
          </button>
        </div>
      )}

      {draft.status !== "idle" && (
        <div className="card">
          <h3>Steps 2–6: Draft, Review, Compile</h3>
          <ProgressLog events={draft.events} />
          {draft.error && <div className="error-text">{draft.error}</div>}
          {draftFailed && <div className="error-text">Drafting failed — see the log above.</div>}
          {draftFilesUnknown && (
            <div className="error-text">
              The run finished, but the file paths could not be determined automatically. Check{" "}
              <code>cv/</code> and <code>cover_letters/</code> directly.
            </div>
          )}
          {draftFiles && (
            <div className="toolbar">
              <a href={`/api/files/${draftFiles.cv_pdf}`} target="_blank" rel="noreferrer">
                Open CV PDF
              </a>
              <a href={`/api/files/${draftFiles.cover_letter_pdf}`} target="_blank" rel="noreferrer">
                Open Cover Letter PDF
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
