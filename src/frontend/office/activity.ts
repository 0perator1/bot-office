import { getLocale, type Lang } from "../i18n";

export interface ActivityEntry {
  id: number;
  at: number;
  botId: string;
  state: string;
  text: string;
}

export const ACTIVITY_MAX = 8;
const HISTORY_BUFFER_MAX = 120;

const KNOWN_STATES = new Set(["working", "waiting", "idle", "done", "pause", "error"]);

/** CSS class name for the font-independent status dot. */
export function statusDotClass(state: string): string {
  const s = KNOWN_STATES.has(state) ? state : "idle";
  return `status-dot status-${s}`;
}

export function formatActivityTime(ts: number, lang?: Lang): string {
  const locale = lang ? (lang === "de" ? "de-DE" : "en-GB") : getLocale();
  return new Intl.DateTimeFormat(locale, {
    timeZone: "Europe/Berlin",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(ts));
}

export interface ActivityLog {
  record(botId: string, state: string, text: string, at?: number): ActivityEntry | null;
  entries(): readonly ActivityEntry[];
  forBot(botId: string, limit?: number): ActivityEntry[];
  clear(): void;
}

export function createActivityLog(maxEntries = ACTIVITY_MAX): ActivityLog {
  const last = new Map<string, string>();
  const items: ActivityEntry[] = [];
  const allItems: ActivityEntry[] = [];
  let seq = 0;

  return {
    record(botId, state, text, at = Date.now()) {
      const clean = (text ?? "").trim();
      const key = `${state}|${clean}`;
      const prev = last.get(botId);
      if (prev === key) return null;
      last.set(botId, key);
      // Skip the initial idle baseline when bots are created.
      if (prev === undefined && state === "idle" && !clean) return null;
      const entry: ActivityEntry = { id: ++seq, at, botId, state, text: clean };
      items.unshift(entry);
      if (items.length > maxEntries) items.length = maxEntries;
      allItems.unshift(entry);
      if (allItems.length > HISTORY_BUFFER_MAX) allItems.length = HISTORY_BUFFER_MAX;
      return entry;
    },
    entries: () => items,
    forBot(botId, limit = 5) {
      const out: ActivityEntry[] = [];
      for (const e of allItems) {
        if (e.botId === botId) {
          out.push(e);
          if (out.length >= limit) break;
        }
      }
      return out;
    },
    clear() {
      last.clear();
      items.length = 0;
      allItems.length = 0;
    },
  };
}
