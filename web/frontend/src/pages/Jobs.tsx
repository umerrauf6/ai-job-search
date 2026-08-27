import { useEffect, useState } from "react";
import { api, type SeenJobDto } from "../lib/api.js";
import StatusBadge from "../components/StatusBadge.js";

export default function Jobs() {
  const [jobs, setJobs] = useState<SeenJobDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .jobs()
      .then((r) => setJobs(r.jobs))
      .catch((e) => setError(String(e)));
  }, []);

  return (
    <div>
      <h2>Scraped Jobs</h2>
      <div className="card">
        {error && <div className="error-text">{error}</div>}
        {jobs === null && !error && <div className="empty-state">Loading…</div>}
        {jobs !== null && jobs.length === 0 && (
          <div className="empty-state">
            No jobs scraped yet. Run <code>/scrape</code> in Claude Code, or use the Scrape
            action here once Phase 1 ships.
          </div>
        )}
        {jobs !== null && jobs.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Company</th>
                <th>Status</th>
                <th>Fit Score</th>
                <th>Verdict</th>
                <th>First Seen</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr key={job.key}>
                  <td>
                    <a href={job.url} target="_blank" rel="noreferrer">
                      {job.title}
                    </a>
                  </td>
                  <td>{job.company}</td>
                  <td>{job.status && <StatusBadge status={job.status} />}</td>
                  <td>{job.rank_score ?? "—"}</td>
                  <td>{job.rank_verdict ?? "—"}</td>
                  <td>{job.first_seen}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
