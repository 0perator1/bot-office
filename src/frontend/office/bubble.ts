import { MESSAGES, getLang, translate, translateDepartment, type Lang, type MessageKey } from "../i18n";

export const ACTIVE_STATES = ["working", "waiting", "error", "pause"] as const;

export function isActiveState(state: string): boolean {
  return (ACTIVE_STATES as readonly string[]).includes(state);
}

const rank = (s: string) =>
  s === "error" ? 0 : s === "waiting" ? 1 : s === "working" ? 2 : s === "pause" ? 3 : 9;

/** Every active bot (`working`, `waiting`, `error`, `pause`) gets a speech bubble. */
export function pickBubbleIds(list: ReadonlyArray<{ id: string; state: string }>): Set<string> {
  return new Set(
    list
      .filter((b) => isActiveState(b.state))
      .sort((a, b) => rank(a.state) - rank(b.state) || a.id.localeCompare(b.id))
      .map((b) => b.id),
  );
}

/** Localized label of a status (`Working`, `Arbeitet`, ...). Unknown states fall back to the raw value. */
export function stateLabel(state: string, lang: Lang = getLang()): string {
  const key = `state.${state}` as MessageKey;
  return key in MESSAGES[lang] ? translate(lang, key) : state;
}

/** Fallback text of a speech bubble when the bot has no status text. */
export function bubbleFallback(state: string, lang: Lang = getLang()): string {
  const key = `bubble.${state}` as MessageKey;
  return key in MESSAGES[lang] ? translate(lang, key) : translate(lang, "bubble.working");
}

/** Hover tooltip: `Name · Department`, plus the status (and text) when the bot is active or has a text. */
export function formatTooltip(
  member: { label: string; department: string },
  status?: { state: string; text: string } | null,
  lang: Lang = getLang(),
): string {
  const base = `${member.label} · ${translateDepartment(member.department, lang)}`;
  if (!status) return base;
  const text = status.text.trim();
  if (!isActiveState(status.state) && !text) return base;
  const label = stateLabel(status.state, lang);
  return `${base} · ${text ? `${label}: ${text}` : label}`;
}
