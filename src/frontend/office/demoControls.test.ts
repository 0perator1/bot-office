import { describe, expect, it } from "vitest";
import { createDemoOverrides, DEMO_STATE_OPTIONS, STATUS_TEXT_MAX } from "./demoControls";

describe("demo overrides", () => {
  it("stores a validated status under the canonical agent id", () => {
    const o = createDemoOverrides();
    const res = o.set("zora", "working", "  Plant den Tag  ", 1000);
    expect(res).toEqual({
      ok: true,
      entry: { agent: "Jarvis", state: "working", text: "Plant den Tag", updatedAt: 1000 },
    });
    expect(o.toAgents().Jarvis.text).toBe("Plant den Tag");
  });

  it("caps the text at the shared maximum", () => {
    const o = createDemoOverrides();
    const res = o.set("Update", "waiting", "x".repeat(STATUS_TEXT_MAX + 30));
    expect(res.ok && res.entry.text).toHaveLength(STATUS_TEXT_MAX);
  });

  it("rejects an unknown state or a missing agent like the API", () => {
    const o = createDemoOverrides();
    expect(o.set("Zora", "flying", "")).toEqual({ ok: false, error: "ungültiger state" });
    expect(o.set("", "working", "")).toEqual({ ok: false, error: "agent und state erforderlich" });
    expect(o.size).toBe(0);
  });

  it("overwrites per agent and clears everything", () => {
    const o = createDemoOverrides();
    o.set("Postfach", "working", "a");
    o.set("Postfach", "error", "b");
    o.set("Recherche", "pause", "");
    expect(o.size).toBe(2);
    expect(o.toAgents().Postfach).toMatchObject({ state: "error", text: "b" });
    o.clear();
    expect(o.size).toBe(0);
    expect(o.toAgents()).toEqual({});
  });

  it("offers only states the parser accepts", () => {
    const o = createDemoOverrides();
    for (const opt of DEMO_STATE_OPTIONS) expect(o.set("Zora", opt.value, "").ok).toBe(true);
  });
});
