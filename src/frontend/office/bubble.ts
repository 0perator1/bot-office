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

const STATE_LABELS: Record<string, string> = {
  working: "Arbeitet",
  waiting: "Wartet auf dich",
  error: "Fehler",
  pause: "Pause",
  done: "Fertig",
};

/** Hover tooltip: `Name · Abteilung`, plus the status (and text) when the bot is active or has a text. */
export function formatTooltip(
  member: { label: string; department: string },
  status?: { state: string; text: string } | null,
): string {
  const base = `${member.label} · ${member.department}`;
  if (!status) return base;
  const text = status.text.trim();
  if (!isActiveState(status.state) && !text) return base;
  const label = STATE_LABELS[status.state] ?? status.state;
  return `${base} · ${text ? `${label}: ${text}` : label}`;
}
