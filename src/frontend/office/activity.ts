/** Pure logic for the activity feed (last status changes). */

export interface ActivityEntry {
  id: number;
  ts: number;
  botId: string;
  state: string;
  text: string;
}

export interface ActivityLog {
  /** Records a status. Returns the new entry, or null if nothing really changed. */
  record: (botId: string, state: string, text: string, ts?: number) => ActivityEntry | null;
  /** Newest first. */
  entries: () => ActivityEntry[];
  clear: () => void;
}

export const ACTIVITY_MAX = 8;

export function createActivityLog(max = ACTIVITY_MAX): ActivityLog {
  let list: ActivityEntry[] = [];
  const last = new Map<string, { state: string; text: string }>();
  let nextId = 1;
  return {
    record(botId, state, text, ts = Date.now()) {
      const cleanText = (text ?? "").trim(); // callers may pass undefined at runtime
      // An unseen bot counts as idle without text: no entry for the baseline.
      const prev = last.get(botId) ?? { state: "idle", text: "" };
      if (prev.state === state && prev.text === cleanText) return null;
      last.set(botId, { state, text: cleanText });
      const entry: ActivityEntry = { id: nextId++, ts, botId, state, text: cleanText };
      list = [entry, ...list].slice(0, max);
      return entry;
    },
    entries: () => list.slice(),
    clear() {
      list = [];
      last.clear();
    },
  };
}

/** Statuses that have their own dot colour; anything else is shown like `idle`. */
export const DOT_STATES = ["working", "waiting", "idle", "pause", "error"] as const;

/** CSS class of the font-independent status dot (`status-dot status-<state>`). */
export function statusDotClass(state: string): string {
  const known = (DOT_STATES as readonly string[]).includes(state) || state === "done";
  return `status-dot status-${known ? state : "idle"}`;
}

/** HH:MM:SS in Berlin time, formatted for the given locale. */
export function formatActivityTime(ts: number, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone: "Europe/Berlin",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date(ts));
}
