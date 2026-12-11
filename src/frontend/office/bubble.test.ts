import { describe, expect, it } from "vitest";
import { formatTooltip, pickBubbleIds } from "./bubble";

describe("pickBubbleIds", () => {
  it("gives every active bot a bubble, even when more than two are active", () => {
    const ids = pickBubbleIds([
      { id: "Entwicklung", state: "working" },
      { id: "Jarvis", state: "waiting" },
      { id: "Netzwerk", state: "error" },
      { id: "Recherche", state: "pause" },
      { id: "Update", state: "idle" },
      { id: "Postfach", state: "done" },
    ]);
    expect([...ids].sort()).toEqual(["Entwicklung", "Jarvis", "Netzwerk", "Recherche"]);
  });

  it("returns an empty set when nobody is active", () => {
    expect(pickBubbleIds([{ id: "Update", state: "idle" }]).size).toBe(0);
  });
});

describe("formatTooltip", () => {
  const m = { label: "Entwicklung", department: "Entwicklung" };
  it("shows name and department for an idle bot without text", () => {
    expect(formatTooltip(m, { state: "idle", text: "" })).toBe("Entwicklung · Entwicklung");
    expect(formatTooltip(m, null)).toBe("Entwicklung · Entwicklung");
  });

  it("adds status and status text for an active bot", () => {
    expect(formatTooltip(m, { state: "working", text: "Schreibt Tests" })).toBe(
      "Entwicklung · Entwicklung · Arbeitet: Schreibt Tests",
    );
    expect(formatTooltip(m, { state: "error", text: "" })).toBe("Entwicklung · Entwicklung · Fehler");
  });
});
