import { describe, expect, it } from "vitest";
import { isEditableTarget, resolveShortcut } from "./shortcuts";

describe("isEditableTarget", () => {
  it("detects input, textarea, select and contentEditable elements", () => {
    expect(isEditableTarget({ tagName: "INPUT" } as unknown as EventTarget)).toBe(true);
    expect(isEditableTarget({ tagName: "textarea" } as unknown as EventTarget)).toBe(true);
    expect(isEditableTarget({ tagName: "SELECT" } as unknown as EventTarget)).toBe(true);
    expect(isEditableTarget({ tagName: "DIV", isContentEditable: true } as unknown as EventTarget)).toBe(
      true,
    );
    expect(
      isEditableTarget({
        tagName: "DIV",
        getAttribute: (name: string) => (name === "contenteditable" ? "true" : null),
      } as unknown as EventTarget),
    ).toBe(true);
    expect(
      isEditableTarget({
        tagName: "SPAN",
        closest: () => ({ tagName: "DIV" }),
      } as unknown as EventTarget),
    ).toBe(true);
  });

  it("returns false for regular elements and null", () => {
    expect(isEditableTarget(null)).toBe(false);
    expect(isEditableTarget(undefined)).toBe(false);
    expect(isEditableTarget({ tagName: "BUTTON", isContentEditable: false } as unknown as EventTarget)).toBe(
      false,
    );
    expect(isEditableTarget({ tagName: "BODY" } as unknown as EventTarget)).toBe(false);
  });
});

describe("resolveShortcut", () => {
  const base = { helpOpen: false, demoAvailable: true };

  it("maps single-key shortcuts case-insensitively", () => {
    expect(resolveShortcut({ key: "t" }, base)).toBe("toggle-theme");
    expect(resolveShortcut({ key: "T" }, base)).toBe("toggle-theme");
    expect(resolveShortcut({ key: "l" }, base)).toBe("toggle-lang");
    expect(resolveShortcut({ key: "s" }, base)).toBe("toggle-sim");
    expect(resolveShortcut({ key: "a" }, base)).toBe("toggle-activity");
    expect(resolveShortcut({ key: "h" }, base)).toBe("toggle-timeline");
    expect(resolveShortcut({ key: "d" }, base)).toBe("toggle-demo");
    expect(resolveShortcut({ key: "?" }, base)).toBe("toggle-help");
  });

  it("disables demo shortcut outside demo mode", () => {
    expect(resolveShortcut({ key: "d" }, { helpOpen: false, demoAvailable: false })).toBeNull();
  });

  it("ignores keys when modifier keys are pressed", () => {
    expect(resolveShortcut({ key: "t", ctrlKey: true }, base)).toBeNull();
    expect(resolveShortcut({ key: "l", metaKey: true }, base)).toBeNull();
    expect(resolveShortcut({ key: "s", altKey: true }, base)).toBeNull();
    expect(resolveShortcut({ key: "?", ctrlKey: true }, base)).toBeNull();
  });

  it("ignores keys when focus is in an editable field", () => {
    const input = { tagName: "INPUT" } as unknown as EventTarget;
    expect(resolveShortcut({ key: "t", target: input }, base)).toBeNull();
    expect(resolveShortcut({ key: "?", target: input }, base)).toBeNull();
  });

  it("handles Escape and blocks background shortcuts while help modal is open", () => {
    expect(resolveShortcut({ key: "Escape" }, { helpOpen: false, demoAvailable: true })).toBeNull();
    expect(resolveShortcut({ key: "Escape" }, { helpOpen: true, demoAvailable: true })).toBe("close-help");
    expect(
      resolveShortcut({ key: "Escape" }, { helpOpen: false, demoAvailable: true, detailOpen: true }),
    ).toBe("close-detail");
    expect(
      resolveShortcut({ key: "Escape" }, { helpOpen: true, demoAvailable: true, detailOpen: true }),
    ).toBe("close-help");
    expect(resolveShortcut({ key: "?" }, { helpOpen: true, demoAvailable: true })).toBe("toggle-help");
    expect(resolveShortcut({ key: "t" }, { helpOpen: true, demoAvailable: true })).toBeNull();
    expect(resolveShortcut({ key: "s" }, { helpOpen: true, demoAvailable: true })).toBeNull();
  });

  it("returns null for unmapped keys", () => {
    expect(resolveShortcut({ key: "x" }, base)).toBeNull();
    expect(resolveShortcut({ key: "Enter" }, base)).toBeNull();
  });
});
