import { describe, expect, it } from "vitest";
import { parseStatusUpdate, STATUS_TEXT_MAX } from "./status";

describe("parseStatusUpdate", () => {
  it("accepts a working status and keeps the text", () => {
    const result = parseStatusUpdate({ agent: "Zora", state: "working", text: "Plant den Tag" });
    expect(result).toEqual({ ok: true, agent: "Jarvis", state: "working", text: "Plant den Tag" });
  });

  it("maps display-name aliases to the canonical agent id", () => {
    const result = parseStatusUpdate({
      agent: "Art Director",
      state: "waiting",
      text: "Wartet auf Freigabe",
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.agent).toBe("Bilder");
  });

  it("stores done as idle with empty text", () => {
    const result = parseStatusUpdate({ agent: "Update", state: "done", text: "Fertig" });
    expect(result).toEqual({ ok: true, agent: "Update", state: "idle", text: "" });
  });

  it("rejects a missing agent or state", () => {
    expect(parseStatusUpdate({ state: "working" })).toEqual({
      ok: false,
      error: "agent und state erforderlich",
    });
    expect(parseStatusUpdate({ agent: "Zora" })).toEqual({
      ok: false,
      error: "agent und state erforderlich",
    });
  });

  it("rejects an unknown state", () => {
    expect(parseStatusUpdate({ agent: "Zora", state: "running" })).toEqual({
      ok: false,
      error: "ungültiger state",
    });
  });

  it("rejects a non-object body", () => {
    expect(parseStatusUpdate(null)).toEqual({ ok: false, error: "ungültiger Body" });
    expect(parseStatusUpdate("working")).toEqual({ ok: false, error: "ungültiger Body" });
  });

  it("truncates status text to the maximum length", () => {
    const result = parseStatusUpdate({
      agent: "Postfach",
      state: "working",
      text: "x".repeat(STATUS_TEXT_MAX + 40),
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.text).toHaveLength(STATUS_TEXT_MAX);
      expect(result.agent).toBe("Postfach");
    }
  });
});
