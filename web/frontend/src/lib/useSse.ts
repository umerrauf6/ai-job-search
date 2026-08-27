import { useCallback, useRef, useState } from "react";

export interface SseEvent {
  event: string;
  data: unknown;
}

export type SseStatus = "idle" | "running" | "done" | "error";

// Native EventSource is GET-only and can't send a JSON body or carry our auth
// cookie the way a POST needs to, so this reads the `text/event-stream`
// response of a POST request by hand via fetch's streaming body. Every
// "autonomous, streamed" route (scrape/rank/html-report today; more in later
// phases) uses this same hook.
export function usePostSse() {
  const [events, setEvents] = useState<SseEvent[]>([]);
  const [status, setStatus] = useState<SseStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const start = useCallback(async (url: string, body: unknown) => {
    setEvents([]);
    setError(null);
    setStatus("running");

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch(url, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body ?? {}),
        signal: controller.signal,
      });

      if (res.status === 401) {
        throw new Error("Not authenticated");
      }
      if (!res.ok || !res.body) {
        throw new Error(`${res.status} ${res.statusText}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        // SSE frames are separated by a blank line.
        let sepIndex: number;
        while ((sepIndex = buffer.indexOf("\n\n")) !== -1) {
          const frame = buffer.slice(0, sepIndex);
          buffer = buffer.slice(sepIndex + 2);
          const eventLine = frame.split("\n").find((l) => l.startsWith("event: "));
          const dataLine = frame.split("\n").find((l) => l.startsWith("data: "));
          if (!eventLine || !dataLine) continue;
          const eventName = eventLine.slice("event: ".length);
          const data = JSON.parse(dataLine.slice("data: ".length));
          setEvents((prev) => [...prev, { event: eventName, data }]);
        }
      }
      setStatus("done");
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        setStatus("done");
        return;
      }
      setError(err instanceof Error ? err.message : String(err));
      setStatus("error");
    }
  }, []);

  const abort = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  return { events, status, error, start, abort };
}
