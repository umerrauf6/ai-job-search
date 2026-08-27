// Thin typed fetch client. All requests include credentials so the iron-session
// cookie round-trips; a 401 anywhere means "not logged in" and the caller should
// route to /login rather than treat it as a generic error.
export class UnauthenticatedError extends Error {}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    credentials: "include",
    headers: {
      // Only set Content-Type when there's a body: Fastify's JSON body parser
      // 400s on an empty body sent with Content-Type: application/json (e.g. logout).
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  if (res.status === 401) {
    throw new UnauthenticatedError("Not authenticated");
  }
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status} ${res.statusText}: ${body}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  login: (password: string) =>
    request<{ ok: true }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ password }),
    }),
  logout: () => request<{ ok: true }>("/api/auth/logout", { method: "POST" }),
  me: () => request<{ authenticated: boolean }>("/api/auth/me"),
  tracker: () => request<{ rows: TrackerRowDto[] }>("/api/tracker"),
  jobs: () => request<{ jobs: SeenJobDto[] }>("/api/jobs"),
};

// Kept as plain DTOs here (rather than importing @ai-job-search/shared) so the
// frontend build has no dependency on the shared workspace package's build step.
export interface TrackerRowDto {
  date: string;
  company: string;
  sector: string;
  role: string;
  role_type: string;
  channel: string;
  status: string;
  contact_person: string;
  fit_rating: string;
  notes: string;
  cv_file: string;
  cover_letter_file: string;
  source: string;
  deadline: string;
}

export interface SeenJobDto {
  key: string;
  title: string;
  company: string;
  url: string;
  first_seen: string;
  deadline?: string | null;
  status?: string;
  rank_score?: number;
  rank_verdict?: string;
}
