import { describe, expect, it } from "vitest";
import { ACTIVITY_MAX, createActivityLog, formatActivityTime, statusDotClass } from "./activity";

describe("activity log", () => {
  it("ignores the idle baseline", () => {
    const log = createActivityLog();
    expect(log.record("zora", "idle", "")).toBeNull();
    expect(log.entries()).toHaveLength(0);
  });

  it("records changes newest first and filters duplicates", () => {
    const log = createActivityLog();
    expect(log.record("zora", "working", "Build", 1000)).not.toBeNull();
    expect(log.record("zora", "working", "Build", 2000)).toBeNull();
    expect(log.record("zora", "working", "  Build  ", 3000)).toBeNull();
    expect(log.record("zora", "working", "Deploy", 4000)).not.toBeNull();
    expect(log.record("zora", "idle", "", 5000)).not.toBeNull();
    const e = log.entries();
    expect(e.map((x) => x.state)).toEqual(["idle", "working", "working"]);
    expect(e[1].text).toBe("Deploy");
  });

  it("tolerates a missing text", () => {
    const log = createActivityLog();
    expect(log.record("a", "working", undefined as unknown as string)?.text).toBe("");
  });

  it("tracks bots independently", () => {
    const log = createActivityLog();
    log.record("a", "working", "x");
    expect(log.record("b", "working", "x")).not.toBeNull();
    expect(log.entries()).toHaveLength(2);
  });

  it("keeps only the newest entries", () => {
    const log = createActivityLog();
    for (let i = 0; i < ACTIVITY_MAX + 4; i++) log.record("a", "working", `t${i}`);
    const e = log.entries();
    expect(e).toHaveLength(ACTIVITY_MAX);
    expect(e[0].text).toBe(`t${ACTIVITY_MAX + 3}`);
  });

  it("clear resets the baseline", () => {
    const log = createActivityLog();
    log.record("a", "working", "x");
    log.clear();
    expect(log.entries()).toHaveLength(0);
    expect(log.record("a", "working", "x")).not.toBeNull();
  });

  it("uses no emoji or symbol characters for status icons", () => {
    for (const s of ["working", "waiting", "idle", "pause", "error", "done", "x"]) {
      expect(statusDotClass(s)).toMatch(/^[a-z -]+$/);
    }
  });

  it("gives unique ids and has icons and time format", () => {
    const log = createActivityLog();
    const a = log.record("a", "working", "1")!;
    const b = log.record("a", "error", "2")!;
    expect(a.id).not.toBe(b.id);
    expect(statusDotClass("error")).toBe("status-dot status-error");
    expect(statusDotClass("working")).toBe("status-dot status-working");
    expect(statusDotClass("unknown")).toBe("status-dot status-idle");
    expect(formatActivityTime(Date.UTC(2026, 0, 15, 11, 5, 9), "en")).toBe("12:05:09");
  });
});
