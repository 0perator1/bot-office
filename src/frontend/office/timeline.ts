export type TimelineState = "working" | "waiting" | "error" | "pause" | "idle";

export interface TimelineEvent {
  botId: string;
  state: TimelineState;
  at: number;
}

export interface TimelineSegment {
  state: TimelineState;
  startMs: number;
  endMs: number;
  leftPct: number;
  widthPct: number;
}

export const DAY_MS = 24 * 60 * 60 * 1000;

export function normalizeTimelineState(state: string): TimelineState {
  if (state === "working" || state === "waiting" || state === "error" || state === "pause") {
    return state;
  }
  return "idle";
}

/** Local midnight timestamp (00:00:00.000) in the browser's timezone. */
export function startOfLocalDay(now: number): number {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makePrng(seed: number): () => number {
  let s = seed || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

interface StoredPoint {
  state: TimelineState;
  at: number;
}

export interface TimelineStore {
  record(botId: string, state: string, at?: number): void;
  hydrate(events: ReadonlyArray<{ botId: string; state: string; at: number }>, now?: number): void;
  seedDemo(botIds: readonly string[], now?: number): void;
  getSegments(botId: string, now?: number): TimelineSegment[];
  getTotals(botId: string, now?: number): Record<TimelineState, number>;
  dayStartMs(now?: number): number;
  clear(now?: number): void;
}

export function createTimelineStore(initialNow = Date.now()): TimelineStore {
  let dayStart = startOfLocalDay(initialNow);
  const byBot = new Map<string, StoredPoint[]>();
  const carryState = new Map<string, TimelineState>();

  function resetIfNewDay(now: number) {
    const nextDay = startOfLocalDay(now);
    if (nextDay === dayStart) return;
    if (nextDay > dayStart) {
      const nextCarry = new Map<string, TimelineState>();
      for (const [botId, pts] of byBot) {
        if (pts.length > 0) nextCarry.set(botId, pts[pts.length - 1].state);
      }
      for (const [botId, st] of carryState) {
        if (!nextCarry.has(botId)) nextCarry.set(botId, st);
      }
      carryState.clear();
      for (const [botId, st] of nextCarry) carryState.set(botId, st);
    } else {
      carryState.clear();
    }
    byBot.clear();
    dayStart = nextDay;
  }

  function record(botId: string, rawState: string, at = Date.now()) {
    if (!botId) return;
    resetIfNewDay(at);
    const state = normalizeTimelineState(rawState);
    if (at < dayStart) {
      carryState.set(botId, state);
      return;
    }
    let pts = byBot.get(botId);
    if (!pts) {
      pts = [];
      byBot.set(botId, pts);
    }
    if (pts.length > 0 && pts[pts.length - 1].state === state && at >= pts[pts.length - 1].at) {
      return;
    }
    pts.push({ state, at });
    if (pts.length > 1 && pts[pts.length - 2].at > at) {
      pts.sort((a, b) => a.at - b.at);
      dedupeInPlace(pts);
    }
  }

  function hydrate(events: ReadonlyArray<{ botId: string; state: string; at: number }>, now = Date.now()) {
    resetIfNewDay(now);
    const preMidnight = new Map<string, { state: TimelineState; at: number }>();
    const todayByBot = new Map<string, StoredPoint[]>();
    for (const ev of events) {
      if (!ev.botId || !Number.isFinite(ev.at)) continue;
      const state = normalizeTimelineState(ev.state);
      if (ev.at < dayStart) {
        const prev = preMidnight.get(ev.botId);
        if (!prev || ev.at >= prev.at) preMidnight.set(ev.botId, { state, at: ev.at });
      } else if (ev.at <= dayStart + DAY_MS) {
        let list = todayByBot.get(ev.botId);
        if (!list) {
          list = [];
          todayByBot.set(ev.botId, list);
        }
        list.push({ state, at: ev.at });
      }
    }
    for (const [botId, p] of preMidnight) carryState.set(botId, p.state);
    for (const [botId, incoming] of todayByBot) {
      const existing = byBot.get(botId) ?? [];
      const merged = [...existing, ...incoming].sort((a, b) => a.at - b.at);
      dedupeInPlace(merged);
      byBot.set(botId, merged);
    }
  }

  /**
   * Populate a plausible, deterministic simulated day up to `now` for demo mode.
   * Works cleanly at any time of day (even shortly after local midnight).
   */
  function seedDemo(botIds: readonly string[], now = Date.now()) {
    resetIfNewDay(now);
    const elapsed = Math.max(0, Math.min(DAY_MS, now - dayStart));
    if (elapsed < 60_000) return;

    const statesPool: TimelineState[] = [
      "working",
      "working",
      "working",
      "idle",
      "idle",
      "pause",
      "waiting",
      "working",
      "idle",
      "error",
    ];

    for (const botId of botIds) {
      const rand = makePrng(hashString(botId) ^ (dayStart >>> 0));
      const pts: StoredPoint[] = [];
      // Start the day idle, then generate 6-14 transitions distributed across elapsed time
      pts.push({ state: "idle", at: dayStart });
      const blockCount = Math.max(4, Math.min(14, Math.round(elapsed / (45 * 60_000)) + 4));
      let cursor = dayStart + Math.floor(elapsed * (0.04 + rand() * 0.14));
      const stepBase = (elapsed * 0.85) / blockCount;

      for (let i = 0; i < blockCount && cursor < now - 30_000; i++) {
        const nextState = statesPool[Math.floor(rand() * statesPool.length)];
        if (pts[pts.length - 1].state !== nextState) {
          pts.push({ state: nextState, at: Math.round(cursor) });
        }
        const factor = nextState === "error" ? 0.28 : nextState === "pause" ? 0.45 : 0.7 + rand() * 0.9;
        cursor += Math.max(60_000, stepBase * factor);
      }
      dedupeInPlace(pts);
      byBot.set(botId, pts);
    }
  }

  function getSegments(botId: string, now = Date.now()): TimelineSegment[] {
    resetIfNewDay(now);
    const dayEnd = Math.min(now, dayStart + DAY_MS);
    if (dayEnd <= dayStart) return [];

    const pts = byBot.get(botId) ?? [];
    const startState = carryState.get(botId) ?? "idle";
    const segments: TimelineSegment[] = [];

    let curState: TimelineState = startState;
    let curStart = dayStart;

    for (const pt of pts) {
      const t = Math.max(dayStart, Math.min(dayEnd, pt.at));
      if (t > curStart) {
        segments.push(toSegment(curState, curStart, t, dayStart));
      }
      curState = pt.state;
      curStart = t;
    }

    if (dayEnd > curStart) {
      segments.push(toSegment(curState, curStart, dayEnd, dayStart));
    }

    return segments;
  }

  function getTotals(botId: string, now = Date.now()): Record<TimelineState, number> {
    const totals: Record<TimelineState, number> = {
      working: 0,
      waiting: 0,
      error: 0,
      pause: 0,
      idle: 0,
    };
    for (const seg of getSegments(botId, now)) {
      totals[seg.state] += seg.endMs - seg.startMs;
    }
    return totals;
  }

  function clear(now = Date.now()) {
    dayStart = startOfLocalDay(now);
    byBot.clear();
    carryState.clear();
  }

  return {
    record,
    hydrate,
    seedDemo,
    getSegments,
    getTotals,
    dayStartMs: (now = Date.now()) => {
      resetIfNewDay(now);
      return dayStart;
    },
    clear,
  };
}

function dedupeInPlace(pts: StoredPoint[]) {
  let write = 0;
  for (let i = 0; i < pts.length; i++) {
    if (write === 0 || pts[write - 1].state !== pts[i].state) {
      pts[write++] = pts[i];
    }
  }
  pts.length = write;
}

function toSegment(state: TimelineState, startMs: number, endMs: number, dayStart: number): TimelineSegment {
  const leftPct = ((startMs - dayStart) / DAY_MS) * 100;
  const widthPct = ((endMs - startMs) / DAY_MS) * 100;
  return { state, startMs, endMs, leftPct, widthPct };
}

export function formatDuration(ms: number, lang: "en" | "de"): string {
  const totalMin = Math.floor(Math.max(0, ms) / 60_000);
  if (totalMin < 1) return lang === "de" ? "< 1 Min." : "< 1m";
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hours === 0) return lang === "de" ? `${mins} Min.` : `${mins}m`;
  if (mins === 0) return lang === "de" ? `${hours} Std.` : `${hours}h`;
  return lang === "de" ? `${hours} Std. ${mins} Min.` : `${hours}h ${mins}m`;
}

export function formatRelativeTime(ts: number, now: number, lang: "en" | "de"): string {
  if (!ts || !Number.isFinite(ts)) return lang === "de" ? "gerade eben" : "just now";
  const diffSec = Math.max(0, Math.floor((now - ts) / 1000));
  if (diffSec < 45) return lang === "de" ? "gerade eben" : "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return lang === "de" ? `vor ${diffMin} Min.` : `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  const remMin = diffMin % 60;
  if (diffHours < 24) {
    if (remMin === 0) return lang === "de" ? `vor ${diffHours} Std.` : `${diffHours}h ago`;
    return lang === "de" ? `vor ${diffHours} Std. ${remMin} Min.` : `${diffHours}h ${remMin}m ago`;
  }
  const days = Math.floor(diffHours / 24);
  return lang === "de" ? `vor ${days} T.` : `${days}d ago`;
}
