import { useEffect, useState } from "react";
import { api, type TrackerRowDto } from "../lib/api.js";
import StatusBadge from "../components/StatusBadge.js";

export default function Dashboard() {
  const [rows, setRows] = useState<TrackerRowDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .tracker()
      .then((r) => setRows(r.rows))
      .catch((e) => setError(String(e)));
  }, []);

  return (
    <div>
      <h2>Application Tracker</h2>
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
