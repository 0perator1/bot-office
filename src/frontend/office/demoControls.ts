import { parseStatusUpdate, STATUS_TEXT_MAX, type AgentState } from "../../shared/status";

export { STATUS_TEXT_MAX };

/** States offered in the demo panel (`done` is stored as `idle`, so it is not listed). */
export const DEMO_STATE_OPTIONS: ReadonlyArray<{ value: AgentState; label: string }> = [
  { value: "working", label: "Arbeitet" },
  { value: "waiting", label: "Wartet auf dich" },
  { value: "error", label: "Fehler" },
  { value: "pause", label: "Pause" },
  { value: "idle", label: "Frei" },
];

export interface DemoEntry {
  agent: string;
  state: AgentState;
  text: string;
  updatedAt: number;
}

export type DemoSetResult = { ok: true; entry: DemoEntry } | { ok: false; error: string };

/** Manual status overrides for the static demo, validated like the real `POST /api/status`. */
export function createDemoOverrides() {
  const entries = new Map<string, DemoEntry>();
  return {
    set(agent: string, state: string, text: string, now = Date.now()): DemoSetResult {
      const parsed = parseStatusUpdate({ agent, state, text: text.trim() });
      if (!parsed.ok) return { ok: false, error: parsed.error };
      const entry: DemoEntry = {
        agent: parsed.agent,
        state: parsed.state,
        text: parsed.text,
        updatedAt: now,
      };
      entries.set(parsed.agent, entry);
      return { ok: true, entry };
    },
    clear() {
      entries.clear();
    },
    get size() {
      return entries.size;
    },
    /** Shape expected by the snapshot handler (`agents` map). */
    toAgents(): Record<string, DemoEntry> {
      return Object.fromEntries(entries);
    },
  };
}

export type DemoOverrides = ReturnType<typeof createDemoOverrides>;
