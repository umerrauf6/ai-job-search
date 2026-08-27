import { randomUUID } from "node:crypto";

// Maps an opaque, web-app-issued flowId to the underlying Agent SDK session
// id for a propose/commit pair (see plan doc). This mapping - not a
// client-side checkbox - is what makes it structurally impossible to hit a
// /commit-shaped route without a prior /propose call: the commit route looks
// up the flowId server-side and 404s if it was never issued (or already
// expired), regardless of what the client claims.
//
// In-memory and single-process is a deliberate scope decision for a
// single-tenant app (see plan doc's "over-built/under-built" section) - a
// restart loses in-flight flows, and the user just re-runs the propose step.
interface FlowRecord {
  sessionId: string;
  kind: string;
  createdAt: number;
}

const FLOW_TTL_MS = 60 * 60 * 1000; // 1 hour - plenty of time for a human to review and confirm

const flows = new Map<string, FlowRecord>();

function pruneExpired(): void {
  const cutoff = Date.now() - FLOW_TTL_MS;
  for (const [id, record] of flows) {
    if (record.createdAt < cutoff) flows.delete(id);
  }
}

export function createFlow(sessionId: string, kind: string): string {
  pruneExpired();
  const flowId = randomUUID();
  flows.set(flowId, { sessionId, kind, createdAt: Date.now() });
  return flowId;
}

// Deliberately not single-use: if the draft step fails partway (a LaTeX
// compile error, a transient tool failure) the frontend can retry against the
// same flowId without forcing the user back through evaluate again - resuming
// the same underlying session is safe and idempotent-ish either way.
export function getFlow(flowId: string, kind: string): FlowRecord | undefined {
  pruneExpired();
  const record = flows.get(flowId);
  if (!record || record.kind !== kind) return undefined;
  return record;
}
