import { createActivityLog, formatActivityTime, stateIcon, type ActivityEntry } from "./activity";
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
  who.textContent = `${stateIcon(e.state)} ${TEAM.find((m) => m.id === e.botId)?.label ?? e.botId}`;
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
