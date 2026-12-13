import { describe, expect, it } from "vitest";
import { bubbleFallback, formatTooltip, pickBubbleIds, stateLabel } from "./bubble";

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
  const m = { label: "Postfach", department: "Poststelle" };
  it("shows name and department for an idle bot without text", () => {
    expect(formatTooltip(m, { state: "idle", text: "" }, "en")).toBe("Postfach · Mail room");
    expect(formatTooltip(m, null, "de")).toBe("Postfach · Poststelle");
  });

  it("adds status and status text for an active bot in the chosen language", () => {
    expect(formatTooltip(m, { state: "working", text: "Sorting mail" }, "en")).toBe(
      "Postfach · Mail room · Working: Sorting mail",
    );
    expect(formatTooltip(m, { state: "error", text: "" }, "de")).toBe("Postfach · Poststelle · Fehler");
  });
});

describe("labels", () => {
  it("localizes state labels and bubble fallbacks", () => {
    expect(stateLabel("waiting", "en")).toBe("Waiting for you");
    expect(stateLabel("waiting", "de")).toBe("Wartet auf dich");
    expect(stateLabel("custom", "en")).toBe("custom");
    expect(bubbleFallback("pause", "en")).toBe("Break");
    expect(bubbleFallback("error", "de")).toBe("Fehler");
  });
});
