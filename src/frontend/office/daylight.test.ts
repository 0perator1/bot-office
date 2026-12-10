import { describe, expect, it } from "vitest";
import { DAYLIGHT_PRESETS, isDaylightMode, resolveDaylight, toggleDaylight } from "./daylight";

describe("daylight", () => {
  it("prefers a saved valid choice over the clock", () => {
    expect(resolveDaylight("day", 23)).toBe("day");
    expect(resolveDaylight("night", 12)).toBe("night");
  });

  it("falls back to the hour when nothing valid is saved", () => {
    expect(resolveDaylight(null, 12)).toBe("day");
    expect(resolveDaylight(undefined, 6)).toBe("night");
    expect(resolveDaylight("bogus", 19)).toBe("night");
    expect(resolveDaylight("bogus", 7)).toBe("day");
    expect(resolveDaylight(null, 18)).toBe("day");
  });

  it("toggles between day and night", () => {
    expect(toggleDaylight("day")).toBe("night");
    expect(toggleDaylight("night")).toBe("day");
  });

  it("validates modes and has a preset for each", () => {
    expect(isDaylightMode("day")).toBe(true);
    expect(isDaylightMode("dusk")).toBe(false);
    expect(DAYLIGHT_PRESETS.night.sun).toBeLessThan(DAYLIGHT_PRESETS.day.sun);
  });
});
