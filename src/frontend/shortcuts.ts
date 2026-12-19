/** Keyboard shortcut resolver and listener for the office UI. */
export type ShortcutAction =
  | "toggle-theme"
  | "toggle-lang"
  | "toggle-sim"
  | "toggle-activity"
  | "toggle-demo"
  | "toggle-help"
  | "close-help";

export interface ShortcutEventLike {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  target?: EventTarget | null;
}

export interface ShortcutContext {
  helpOpen: boolean;
  demoAvailable: boolean;
}

interface ElementLike {
  tagName?: string;
  isContentEditable?: boolean;
  getAttribute?: (name: string) => string | null;
  closest?: (selector: string) => unknown;
}

const EDITABLE_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"]);

/** True when typing into a form field or contentEditable region, so single-key shortcuts stay silent. */
export function isEditableTarget(target: EventTarget | null | undefined): boolean {
  if (!target || typeof target !== "object") return false;
  const el = target as ElementLike;
  if (typeof el.tagName === "string" && EDITABLE_TAGS.has(el.tagName.toUpperCase())) return true;
  if (el.isContentEditable === true) return true;
  if (typeof el.getAttribute === "function") {
    const ce = el.getAttribute("contenteditable");
    if (ce === "" || ce === "true" || ce === "plaintext-only") return true;
  }
  if (typeof el.closest === "function") {
    if (el.closest("[contenteditable=''], [contenteditable='true'], [contenteditable='plaintext-only']")) {
      return true;
    }
  }
  return false;
}

/** Map a keydown event to a UI action, or null when the event should be ignored. */
export function resolveShortcut(ev: ShortcutEventLike, ctx: ShortcutContext): ShortcutAction | null {
  if (ev.ctrlKey || ev.metaKey || ev.altKey) return null;

  if (ev.key === "Escape") {
    return ctx.helpOpen ? "close-help" : null;
  }

  if (isEditableTarget(ev.target)) return null;

  if (ev.key === "?") return "toggle-help";

  if (ctx.helpOpen) return null;

  const key = ev.key.toLowerCase();
  if (key === "t") return "toggle-theme";
  if (key === "l") return "toggle-lang";
  if (key === "s") return "toggle-sim";
  if (key === "a") return "toggle-activity";
  if (key === "d") return ctx.demoAvailable ? "toggle-demo" : null;

  return null;
}

export interface ShortcutBindings {
  isEnabled: () => boolean;
  isHelpOpen: () => boolean;
  isDemoAvailable: () => boolean;
  onAction: (action: ShortcutAction) => void;
}

/** Attach a global keydown listener and return an unsubscribe function. */
export function bindShortcuts(bindings: ShortcutBindings, win: Window = window): () => void {
  const onKeyDown = (ev: KeyboardEvent) => {
    if (!bindings.isEnabled()) return;
    const action = resolveShortcut(ev, {
      helpOpen: bindings.isHelpOpen(),
      demoAvailable: bindings.isDemoAvailable(),
    });
    if (!action) return;
    ev.preventDefault();
    bindings.onAction(action);
  };
  win.addEventListener("keydown", onKeyDown);
  return () => win.removeEventListener("keydown", onKeyDown);
}
