import { useCallback, useEffect, useState } from "react";
import { api, type TrackerRowDto } from "../lib/api.js";
import { usePostSse } from "../lib/useSse.js";
import StatusBadge from "../components/StatusBadge.js";
import ProgressLog from "../components/ProgressLog.js";

export default function Dashboard() {
  const [rows, setRows] = useState<TrackerRowDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reportPath, setReportPath] = useState<string | null>(null);
  const htmlReport = usePostSse();

  const loadRows = useCallback(() => {
    api
      .tracker()
      .then((r) => setRows(r.rows))
      .catch((e) => setError(String(e)));
  }, []);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  useEffect(() => {
    if (htmlReport.status !== "done") return;
    const doneEvent = htmlReport.events.find((e) => e.event === "done");
    const outputPath = (doneEvent?.data as { outputPath?: string } | undefined)?.outputPath;
    if (outputPath) setReportPath(outputPath);
  }, [htmlReport.status, htmlReport.events]);

  return (
    <div>
      <h2>Application Tracker</h2>
      <div className="toolbar">
        <button
          onClick={() => htmlReport.start("/api/html-report/generate", {})}
          disabled={htmlReport.status === "running"}
        >
          {htmlReport.status === "running" ? "Generating…" : "Generate report"}
        </button>
        {reportPath && (
          <a href={`/api/files/${reportPath}`} target="_blank" rel="noreferrer">
            Open dashboard.html
          </a>
        )}
      </div>
      <ProgressLog events={htmlReport.events} />
      {htmlReport.error && <div className="error-text">{htmlReport.error}</div>}

      <div className="card">
        {error && <div className="error-text">{error}</div>}
        {rows === null && !error && <div className="empty-state">Loading…</div>}
        {rows !== null && rows.length === 0 && (
          <div className="empty-state">
            No applications tracked yet. Run <code>/apply</code> in Claude Code, or use the
            Apply flow here once Phase 2 ships.
          </div>
        )}
        {rows !== null && rows.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Company</th>
                <th>Role</th>
                <th>Status</th>
                <th>Fit</th>
                <th>Deadline</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={`${row.company}-${row.role}-${i}`}>
                  <td>{row.date}</td>
                  <td>{row.company}</td>
                  <td>{row.role}</td>
                  <td>
                    <StatusBadge status={row.status} />
                  </td>
                  <td>{row.fit_rating}</td>
                  <td>{row.deadline}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
