import { useEffect, useState } from "react";
import { api, type TrackerRowDto } from "../lib/api.js";
import { usePostSse } from "../lib/useSse.js";
import ProgressLog from "../components/ProgressLog.js";

const FINAL_STATUSES = new Set(["hired", "rejected", "no_response", "offer_declined", "withdrawn"]);

export default function Outcome() {
  const [rows, setRows] = useState<TrackerRowDto[] | null>(null);
  const [selected, setSelected] = useState<TrackerRowDto | null>(null);
  const [whatHappened, setWhatHappened] = useState("");
  const outcome = usePostSse();

  useEffect(() => {
    api
      .tracker()
      .then((r) => setRows(r.rows.filter((row) => !FINAL_STATUSES.has(row.status))))
      .catch(() => {});
  }, []);

  const running = outcome.status === "running";

  function handleSubmit() {
    if (!selected) return;
    outcome.start("/api/outcome", {
      company: selected.company,
      role: selected.role || undefined,
      whatHappened,
    });
  }

  return (
    <div>
      <h2>Record an Outcome</h2>
      <div className="card">
        {rows === null && <div className="empty-state">Loading…</div>}
        {rows !== null && rows.length === 0 && (
          <div className="empty-state">No open applications to update — everything is resolved.</div>
        )}
        {rows !== null && rows.length > 0 && (
          <table>
            <thead>
              <tr>
                <th></th>
                <th>Company</th>
                <th>Role</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={`${row.company}-${row.role}-${i}`}>
                  <td>
                    <input
                      type="radio"
                      name="app"
                      checked={selected === row}
                      onChange={() => setSelected(row)}
                      disabled={running}
                    />
                  </td>
                  <td>{row.company}</td>
                  <td>{row.role}</td>
                  <td>{row.status}</td>
                  <td>{row.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selected && (
        <div className="card">
          <h3>
            What happened — {selected.role} at {selected.company}?
          </h3>
          <textarea
            value={whatHappened}
            onChange={(e) => setWhatHappened(e.target.value)}
            disabled={running}
            rows={6}
            placeholder="e.g. Phone screen on 2026-08-20, went well, moving to technical round next week. Recruiter mentioned they liked the AI-tooling experience..."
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
          <button onClick={handleSubmit} disabled={running || whatHappened.trim().length === 0}>
            {running ? "Recording…" : "Record Outcome"}
          </button>
        </div>
      )}

      {outcome.status !== "idle" && (
        <div className="card">
          <ProgressLog events={outcome.events} />
          {outcome.error && <div className="error-text">{outcome.error}</div>}
        </div>
      )}
    </div>
  );
}
