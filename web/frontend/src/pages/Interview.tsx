import { useEffect, useRef, useState } from "react";
import { api, type TrackerRowDto } from "../lib/api.js";
import { usePostSse, type SseEvent } from "../lib/useSse.js";
import ProgressLog from "../components/ProgressLog.js";

const INTERVIEW_ELIGIBLE = new Set(["interview", "offer", "applied"]);

interface ChatTurn {
  role: "assistant" | "user";
  text: string;
}

function textFromEvents(events: SseEvent[]): string {
  return events
    .filter((e) => e.event === "text")
    .map((e) => (e.data as { text: string }).text)
    .join("\n\n");
}

export default function Interview() {
  const [rows, setRows] = useState<TrackerRowDto[] | null>(null);
  const [selected, setSelected] = useState<TrackerRowDto | null>(null);
  const [stage, setStage] = useState("");
  const [date, setDate] = useState("");
  const [format, setFormat] = useState("");
  const [interviewers, setInterviewers] = useState("");
  const [flowId, setFlowId] = useState<string | null>(null);

  const prep = usePostSse();
  const roleplayStart = usePostSse();
  const [chat, setChat] = useState<ChatTurn[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [roleplayActive, setRoleplayActive] = useState(false);
  const [turnBusy, setTurnBusy] = useState(false);
  const [turnEvents, setTurnEvents] = useState<SseEvent[]>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api
      .tracker()
      .then((r) => setRows(r.rows.filter((row) => INTERVIEW_ELIGIBLE.has(row.status))))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (prep.status !== "done") return;
    const flowEvent = prep.events.find((e) => e.event === "flow");
    const data = flowEvent?.data as { flowId?: string } | undefined;
    setFlowId(data?.flowId ?? null);
  }, [prep.status, prep.events]);

  useEffect(() => {
    if (roleplayStart.status !== "done") return;
    const text = textFromEvents(roleplayStart.events);
    if (text) setChat((c) => [...c, { role: "assistant", text }]);
  }, [roleplayStart.status, roleplayStart.events]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat]);

  const running = prep.status === "running";
  const prepText = textFromEvents(prep.events);

  function handlePrep() {
    if (!selected) return;
    setFlowId(null);
    setRoleplayActive(false);
    setChat([]);
    prep.start("/api/interview/prep", {
      company: selected.company,
      role: selected.role || undefined,
      stage,
      date: date || undefined,
      format: format || undefined,
      interviewers: interviewers || undefined,
    });
  }

  function handleStartRoleplay() {
    if (!flowId) return;
    setRoleplayActive(true);
    roleplayStart.start(`/api/interview/roleplay/${flowId}/start`, {});
  }

  async function handleSendTurn() {
    if (!flowId || chatInput.trim().length === 0 || turnBusy) return;
    const message = chatInput.trim();
    setChat((c) => [...c, { role: "user", text: message }]);
    setChatInput("");
    setTurnBusy(true);
    setTurnEvents([]);

    const res = await fetch(`/api/interview/roleplay/${flowId}/turn`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });
    if (!res.ok || !res.body) {
      setTurnBusy(false);
      return;
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    const collected: SseEvent[] = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let sepIndex: number;
      while ((sepIndex = buffer.indexOf("\n\n")) !== -1) {
        const frame = buffer.slice(0, sepIndex);
        buffer = buffer.slice(sepIndex + 2);
        const eventLine = frame.split("\n").find((l) => l.startsWith("event: "));
        const dataLine = frame.split("\n").find((l) => l.startsWith("data: "));
        if (!eventLine || !dataLine) continue;
        collected.push({ event: eventLine.slice(7), data: JSON.parse(dataLine.slice(6)) });
      }
    }
    setTurnEvents(collected);
    const text = textFromEvents(collected);
    if (text) setChat((c) => [...c, { role: "assistant", text }]);
    setTurnBusy(false);
  }

  return (
    <div>
      <h2>Interview Prep</h2>
      <div className="card">
        {rows === null && <div className="empty-state">Loading…</div>}
        {rows !== null && rows.length === 0 && (
          <div className="empty-state">
            No applications with a live interview process (status interview/offer/applied).
          </div>
        )}
        {rows !== null && rows.length > 0 && (
          <table>
            <thead>
              <tr>
                <th></th>
                <th>Company</th>
                <th>Role</th>
                <th>Status</th>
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
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selected && (
        <div className="card">
          <h3>
            {selected.role} at {selected.company}
          </h3>
          <div className="toolbar">
            <input
              type="text"
              placeholder="Stage (phone screen / technical / case / final)"
              value={stage}
              onChange={(e) => setStage(e.target.value)}
              disabled={running}
            />
          </div>
          <div className="toolbar">
            <input type="text" placeholder="Date (optional)" value={date} onChange={(e) => setDate(e.target.value)} disabled={running} />
            <input type="text" placeholder="Format: phone/video/onsite (optional)" value={format} onChange={(e) => setFormat(e.target.value)} disabled={running} />
          </div>
          <div className="toolbar">
            <input type="text" placeholder="Interviewer name(s)/title(s) (optional)" value={interviewers} onChange={(e) => setInterviewers(e.target.value)} disabled={running} />
          </div>
          <button onClick={handlePrep} disabled={running || stage.trim().length === 0}>
            {running ? "Building prep pack…" : "Build Prep Pack"}
          </button>
        </div>
      )}

      {prep.status !== "idle" && (
        <div className="card">
          <ProgressLog events={prep.events.filter((e) => e.event !== "text")} />
          {prepText && (
            <div className="log-panel" style={{ whiteSpace: "pre-wrap", fontFamily: "inherit" }}>
              {prepText}
            </div>
          )}
          {prep.error && <div className="error-text">{prep.error}</div>}
        </div>
      )}

      {flowId && !roleplayActive && (
        <div className="card">
          <button onClick={handleStartRoleplay} disabled={roleplayStart.status === "running"}>
            {roleplayStart.status === "running" ? "Starting…" : "Practice with a Mock Interview"}
          </button>
        </div>
      )}

      {roleplayActive && (
        <div className="card">
          <h3>Mock Interview</h3>
          <div className="log-panel" style={{ maxHeight: "420px" }}>
            {chat.map((turn, i) => (
              <div key={i} className="log-line" style={{ marginBottom: "0.6rem" }}>
                <strong>{turn.role === "assistant" ? "Interviewer: " : "You: "}</strong>
                <span style={{ whiteSpace: "pre-wrap" }}>{turn.text}</span>
              </div>
            ))}
            {(roleplayStart.status === "running" || turnBusy) && (
              <div className="log-line log-muted">thinking…</div>
            )}
            <div ref={chatEndRef} />
          </div>
          {roleplayStart.error && <div className="error-text">{roleplayStart.error}</div>}
          <div className="toolbar" style={{ marginTop: "0.75rem" }}>
            <input
              type="text"
              placeholder="Your answer…"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendTurn()}
              disabled={turnBusy || roleplayStart.status === "running"}
            />
            <button onClick={handleSendTurn} disabled={turnBusy || chatInput.trim().length === 0}>
              {turnBusy ? "Sending…" : "Send"}
            </button>
          </div>
          {turnEvents.some((e) => e.event === "error") && (
            <div className="error-text">
              {String((turnEvents.find((e) => e.event === "error")?.data as { message: string })?.message)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
