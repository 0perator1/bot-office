import { describe, expect, it } from "vitest";
import {
  DAY_MS,
  createTimelineStore,
  formatDuration,
  formatRelativeTime,
  normalizeTimelineState,
  startOfLocalDay,
} from "./timeline";

describe("timeline store", () => {
  const day = new Date(2027, 0, 2, 0, 0, 0, 0).getTime();
  const h = (hours: number) => day + hours * 3_600_000;

  it("normalizes unknown and done states to idle", () => {
    expect(normalizeTimelineState("working")).toBe("working");
    expect(normalizeTimelineState("waiting")).toBe("waiting");
    expect(normalizeTimelineState("error")).toBe("error");
    expect(normalizeTimelineState("pause")).toBe("pause");
    expect(normalizeTimelineState("done")).toBe("idle");
    expect(normalizeTimelineState("other")).toBe("idle");
  });

  it("builds non-overlapping percentage segments from transitions", () => {
    const store = createTimelineStore(h(12));
    store.record("Entwicklung", "working", h(6));
    store.record("Entwicklung", "working", h(7)); // duplicate ignored
    store.record("Entwicklung", "pause", h(9));
    store.record("Entwicklung", "idle", h(10));

    const segs = store.getSegments("Entwicklung", h(12));
    expect(segs.map((s) => s.state)).toEqual(["idle", "working", "pause", "idle"]);
    expect(segs[0].leftPct).toBeCloseTo(0, 5);
    expect(segs[0].widthPct).toBeCloseTo(25, 5);
    expect(segs[1].leftPct).toBeCloseTo(25, 5);
    expect(segs[1].widthPct).toBeCloseTo(12.5, 5);
    expect(segs[2].widthPct).toBeCloseTo((1 / 24) * 100, 5);
    const totalPct = segs.reduce((sum, s) => sum + s.widthPct, 0);
    expect(totalPct).toBeCloseTo(50, 5);

    const totals = store.getTotals("Entwicklung", h(12));
    expect(totals.working).toBe(3 * 3_600_000);
    expect(totals.pause).toBe(1 * 3_600_000);
    expect(totals.idle).toBe(8 * 3_600_000);
  });

  it("resets at local midnight and carries over the active state", () => {
    const store = createTimelineStore(h(23));
    store.record("Zora", "working", h(22));
    expect(store.getSegments("Zora", h(23)).at(-1)?.state).toBe("working");

    const nextDay = day + DAY_MS;
    const nextSegs = store.getSegments("Zora", nextDay + 2 * 3_600_000);
    expect(store.dayStartMs(nextDay + 2 * 3_600_000)).toBe(startOfLocalDay(nextDay));
    expect(nextSegs).toHaveLength(1);
    expect(nextSegs[0].state).toBe("working");
    expect(nextSegs[0].leftPct).toBeCloseTo(0, 5);
    expect(nextSegs[0].widthPct).toBeCloseTo((2 / 24) * 100, 5);
  });

  it("hydrates unsorted server history and uses pre-midnight state as baseline", () => {
    const store = createTimelineStore(h(10));
    store.hydrate(
      [
        { botId: "Jarvis", state: "pause", at: h(9) },
        { botId: "Jarvis", state: "working", at: day - 30 * 60_000 },
        { botId: "Jarvis", state: "waiting", at: h(8) },
      ],
      h(10),
    );
    const segs = store.getSegments("Jarvis", h(10));
    expect(segs.map((s) => s.state)).toEqual(["working", "waiting", "pause"]);
    expect(segs[0].startMs).toBe(day);
    expect(segs[0].endMs).toBe(h(8));
  });

  it("seeds deterministic plausible demo segments at any hour", () => {
    const store = createTimelineStore(h(3.8));
    store.seedDemo(["Zora", "Entwicklung"], h(3.8));
    const segs = store.getSegments("Entwicklung", h(3.8));
    expect(segs.length).toBeGreaterThanOrEqual(2);
    expect(segs[0].startMs).toBe(day);
    expect(segs.at(-1)?.endMs).toBe(h(3.8));
    for (let i = 1; i < segs.length; i++) {
      expect(segs[i].startMs).toBe(segs[i - 1].endMs);
    }
  });

  it("formats durations and relative times in EN and DE", () => {
    expect(formatDuration(20_000, "en")).toBe("< 1m");
    expect(formatDuration(20_000, "de")).toBe("< 1 Min.");
    expect(formatDuration(135 * 60_000, "en")).toBe("2h 15m");
    expect(formatDuration(135 * 60_000, "de")).toBe("2 Std. 15 Min.");

    const now = h(12);
    expect(formatRelativeTime(now - 10_000, now, "en")).toBe("just now");
    expect(formatRelativeTime(now - 10_000, now, "de")).toBe("gerade eben");
    expect(formatRelativeTime(now - 5 * 60_000, now, "en")).toBe("5m ago");
    expect(formatRelativeTime(now - 5 * 60_000, now, "de")).toBe("vor 5 Min.");
    expect(formatRelativeTime(now - 90 * 60_000, now, "en")).toBe("1h 30m ago");
    expect(formatRelativeTime(now - 90 * 60_000, now, "de")).toBe("vor 1 Std. 30 Min.");
  });
});
