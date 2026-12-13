import { afterEach, describe, expect, it } from "vitest";
import {
  DEFAULT_LANG,
  MESSAGES,
  SIM_LINES,
  SIM_TEXT,
  getLang,
  interpolate,
  resolveLang,
  setLang,
  t,
  toggleLang,
  translate,
  translateApiError,
  translateDepartment,
} from "./i18n";
import { TEAM } from "../shared/roster";

afterEach(() => setLang("en", { persist: false }));

describe("i18n", () => {
  it("defaults to English and only accepts valid saved languages", () => {
    expect(DEFAULT_LANG).toBe("en");
    expect(resolveLang(null)).toBe("en");
    expect(resolveLang("fr")).toBe("en");
    expect(resolveLang("de")).toBe("de");
  });

  it("has the same keys in English and German, with no empty strings", () => {
    expect(Object.keys(MESSAGES.de).sort()).toEqual(Object.keys(MESSAGES.en).sort());
    for (const lang of ["en", "de"] as const) {
      for (const value of Object.values(MESSAGES[lang])) expect(value.length).toBeGreaterThan(0);
    }
  });

  it("interpolates variables and keeps unknown placeholders", () => {
    expect(interpolate("{n} working", { n: 3 })).toBe("3 working");
    expect(interpolate("{a} {b}", { a: "x" })).toBe("x {b}");
    expect(translate("de", "counts.waiting", { n: 2 })).toBe("2 warten auf dich");
  });

  it("switches the active language with t() and toggles", () => {
    expect(t("state.waiting")).toBe("Waiting for you");
    setLang("de", { persist: false });
    expect(getLang()).toBe("de");
    expect(t("state.waiting")).toBe("Wartet auf dich");
    expect(toggleLang("de")).toBe("en");
  });

  it("localizes departments and API errors, passing unknown values through", () => {
    expect(translateDepartment("Poststelle", "en")).toBe("Mail room");
    expect(translateDepartment("Poststelle", "de")).toBe("Poststelle");
    expect(translateDepartment("Other", "en")).toBe("Other");
    expect(translateApiError("ungültiger state", "en")).toBe("invalid state");
    expect(translateApiError("something else", "en")).toBe("something else");
  });

  it("covers every roster department and bot with simulated lines in both languages", () => {
    for (const m of TEAM) {
      expect(`dept.${m.department}` in MESSAGES.en).toBe(true);
      expect(SIM_LINES.en[m.id]).toHaveLength(3);
      expect(SIM_LINES.de[m.id]).toHaveLength(3);
    }
    expect(Object.keys(SIM_TEXT.en)).toEqual(Object.keys(SIM_TEXT.de));
  });
});
