import { createActivityLog, formatActivityTime, statusDotClass, type ActivityEntry } from "./activity";
import { stateLabel } from "./bubble";
import { TEAM } from "../../shared/roster";
import { getLocale } from "../i18n";

export interface ActivityFeed {
  record: (botId: string, state: string, text: string) => void;
  /** Re-render all rows (after a language change). */
  rerender: () => void;
}

function rowText(e: ActivityEntry): string {
  return e.text || stateLabel(e.state);
}

function buildRow(e: ActivityEntry): HTMLLIElement {
  const li = document.createElement("li");
  li.dataset.id = String(e.id);
  const time = document.createElement("time");
  time.dateTime = new Date(e.ts).toISOString();
  time.textContent = formatActivityTime(e.ts, getLocale());
  const who = document.createElement("span");
  who.className = "act-bot";
  const dot = document.createElement("span");
  dot.className = statusDotClass(e.state);
  dot.setAttribute("aria-hidden", "true");
  dot.dataset.state = e.state;
  const name = document.createElement("span");
  name.textContent = TEAM.find((m) => m.id === e.botId)?.label ?? e.botId;
  // Status as text for screen readers (the dot itself is decorative).
  const sr = document.createElement("span");
  sr.className = "sr-only act-state";
  sr.textContent = stateLabel(e.state);
  who.appendChild(dot);
  who.appendChild(sr);
  who.appendChild(name);
  const text = document.createElement("span");
  text.className = "act-text";
  text.textContent = rowText(e);
  text.title = rowText(e);
  li.appendChild(time);
  li.appendChild(who);
  li.appendChild(text);
  return li;
}

/** Renders the activity list into `list`; new rows are prepended so screen readers announce only additions. */
export function createActivityFeed(list: HTMLElement): ActivityFeed {
  const log = createActivityLog();
  const rebuild = () => {
    while (list.firstChild) list.removeChild(list.firstChild);
    for (const e of log.entries()) list.appendChild(buildRow(e));
  };
  return {
    record(botId, state, text) {
      const entry = log.record(botId, state, text);
      if (!entry) return;
      list.insertBefore(buildRow(entry), list.firstChild);
      while (list.children.length > log.entries().length) list.lastElementChild?.remove();
    },
    rerender: rebuild,
  };
}
