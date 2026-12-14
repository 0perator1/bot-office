import { describe, expect, it } from "vitest";
import { buildUrl, parseUrlState } from "./urlState";

describe("parseUrlState", () => {
  it("parses valid values", () => {
    expect(parseUrlState("?lang=de&theme=night")).toEqual({ lang: "de", theme: "night" });
    expect(parseUrlState("?theme=day")).toEqual({ theme: "day" });
  });
  it("ignores invalid values and unrelated params", () => {
    expect(parseUrlState("?lang=fr&theme=dusk&simulate=1")).toEqual({});
    expect(parseUrlState("?lang=DE")).toEqual({});
    expect(parseUrlState("")).toEqual({});
  });
});

describe("buildUrl", () => {
  it("keeps other params and the hash", () => {
    const out = buildUrl("https://example.org/app/?simulate=1&x=2#top", { lang: "de" });
    expect(out).toBe("/app/?simulate=1&x=2&lang=de#top");
  });
  it("replaces existing values", () => {
    const out = buildUrl("https://example.org/?lang=en&theme=day", { theme: "night" });
    expect(out).toBe("/?lang=en&theme=night");
  });
  it("is a no-op without a patch", () => {
    expect(buildUrl("https://example.org/?a=1", {})).toBe("/?a=1");
  });
});
