export type ShortcutAction =
  | "toggle-theme"
  | "toggle-lang"
  | "toggle-sim"
  | "toggle-activity"
  | "toggle-timeline"
  | "toggle-demo"
  | "toggle-help"
  | "close-help"
  | "close-detail";

export interface ShortcutContext {
  helpOpen: boolean;
  demoAvailable: boolean;
  detailOpen?: boolean;
}

export interface KeyLike {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  target?: EventTarget | null;
}

interface ElementLike {
  tagName?: string;
  isContentEditable?: boolean;
  getAttribute?: (name: string) => string | null;
  closest?: (selector: string) => unknown;
}

/** True while focus is inside an input, textarea, select or contentEditable element. */
export function isEditableTarget(target: EventTarget | null | undefined): boolean {
  if (!target || typeof target !== "object") return false;
  const el = target as ElementLike;
  const tag = el.tagName?.toUpperCase();
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (el.isContentEditable) return true;
  if (typeof el.getAttribute === "function") {
    const ce = el.getAttribute("contenteditable");
    if (ce !== null && ce !== "false") return true;
  }
  if (typeof el.closest === "function" && el.closest("[contenteditable]:not([contenteditable='false'])")) {
    return true;
  }
  return false;
}

export function resolveShortcut(ev: KeyLike, ctx: ShortcutContext): ShortcutAction | null {
  if (ev.ctrlKey || ev.metaKey || ev.altKey) return null;
  if (ev.key === "Escape") {
    if (ctx.helpOpen) return "close-help";
    if (ctx.detailOpen) return "close-detail";
    return null;
  }
  if (isEditableTarget(ev.target)) return null;
  if (ev.key === "?") return "toggle-help";
  if (ctx.helpOpen) return null;

  switch (ev.key.toLowerCase()) {
    case "t":
      return "toggle-theme";
    case "l":
      return "toggle-lang";
    case "s":
      return "toggle-sim";
    case "a":
      return "toggle-activity";
    case "h":
      return "toggle-timeline";
    case "d":
      return ctx.demoAvailable ? "toggle-demo" : null;
    default:
      return null;
  }
}

export interface ShortcutBindings {
  isEnabled: () => boolean;
  isHelpOpen: () => boolean;
  isDemoAvailable: () => boolean;
  isDetailOpen?: () => boolean;
  onAction: (action: ShortcutAction) => void;
}

export function bindShortcuts(bindings: ShortcutBindings, target: EventTarget = window): () => void {
  const onKeyDown = (event: Event) => {
    if (!bindings.isEnabled()) return;
    const ev = event as KeyboardEvent;
    const action = resolveShortcut(ev, {
      helpOpen: bindings.isHelpOpen(),
      demoAvailable: bindings.isDemoAvailable(),
      detailOpen: bindings.isDetailOpen?.() ?? false,
    });
    if (!action) return;
    ev.preventDefault();
    bindings.onAction(action);
  };
  target.addEventListener("keydown", onKeyDown);
  return () => target.removeEventListener("keydown", onKeyDown);
}
