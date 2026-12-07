import { normalizeAgentName } from "./roster";

export const AGENT_STATES = [
  "working",
  "waiting",
  "error",
  "done",
  "idle",
  "pause",
] as const;

export type AgentState = (typeof AGENT_STATES)[number];

/** Status text is capped so a long payload cannot fill a speech bubble. */
export const STATUS_TEXT_MAX = 120;

export type ParseStatusResult =
  | { ok: true; agent: string; state: AgentState; text: string }
  | { ok: false; error: string };

export function isAgentState(value: string): value is AgentState {
  return (AGENT_STATES as readonly string[]).includes(value);
}

/**
 * Validate and normalize a POST /api/status body.
 * `done` is stored as `idle` with an empty text, matching the Durable Object.
 */
export function parseStatusUpdate(input: unknown): ParseStatusResult {
  if (!input || typeof input !== "object") {
    return { ok: false, error: "ungültiger Body" };
  }
  const body = input as { agent?: unknown; state?: unknown; text?: unknown };
  if (!body.agent || !body.state) {
    return { ok: false, error: "agent und state erforderlich" };
  }
  if (typeof body.state !== "string" || !isAgentState(body.state)) {
    return { ok: false, error: "ungültiger state" };
  }
  const text = String(body.text ?? "").slice(0, STATUS_TEXT_MAX);
  const agent = normalizeAgentName(String(body.agent));
  return {
    ok: true,
    agent,
    state: body.state === "done" ? "idle" : body.state,
    text: body.state === "done" ? "" : text,
  };
}
