import { useCallback, useEffect, useState } from "react";
import { api, type SeenJobDto } from "../lib/api.js";
import { usePostSse } from "../lib/useSse.js";
import StatusBadge from "../components/StatusBadge.js";
import ProgressLog from "../components/ProgressLog.js";

export default function Jobs() {
  const [jobs, setJobs] = useState<SeenJobDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [focus, setFocus] = useState("");
  const scrape = usePostSse();
  const rank = usePostSse();

  const loadJobs = useCallback(() => {
    api
      .jobs()
      .then((r) => setJobs(r.jobs))
      .catch((e) => setError(String(e)));
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  // Re-fetch once a run finishes so the table reflects what /scrape or /rank wrote.
  useEffect(() => {
    if (scrape.status === "done") loadJobs();
  }, [scrape.status, loadJobs]);
  useEffect(() => {
    if (rank.status === "done") loadJobs();
  }, [rank.status, loadJobs]);

  const running = scrape.status === "running" || rank.status === "running";

  return (
    <div>
      <h2>Scraped Jobs</h2>
      <div className="toolbar">
        <input
          type="text"
          placeholder="Focus keyword (optional)"
          value={focus}
          onChange={(e) => setFocus(e.target.value)}
          disabled={running}
        />
        <button
          onClick={() => scrape.start("/api/scrape/run", { focus: focus || undefined })}
          disabled={running}
        >
          {scrape.status === "running" ? "Scraping…" : "Run /scrape"}
        </button>
        <button
          onClick={() => rank.start("/api/rank/run", { focus: focus || undefined })}
          disabled={running}
        >
          {rank.status === "running" ? "Ranking…" : "Run /rank"}
        </button>
      </div>

      <ProgressLog events={scrape.status !== "idle" ? scrape.events : rank.events} />
      {scrape.error && <div className="error-text">{scrape.error}</div>}
      {rank.error && <div className="error-text">{rank.error}</div>}

      <div className="card">
        {error && <div className="error-text">{error}</div>}
        {jobs === null && !error && <div className="empty-state">Loading…</div>}
        {jobs !== null && jobs.length === 0 && (
          <div className="empty-state">
            No jobs scraped yet. Run <code>/scrape</code> above.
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
