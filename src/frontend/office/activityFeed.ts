import { t, type MessageKey } from "../i18n";
import { findMember } from "../team";
import { createActivityLog, formatActivityTime, statusDotClass, type ActivityEntry } from "./activity";

export interface ActivityFeed {
  record(botId: string, state: string, text: string, at?: number): void;
  forBot(botId: string, limit?: number): ActivityEntry[];
  rerender(): void;
  clear(): void;
}

function botLabel(botId: string): string {
  return findMember(botId)?.label ?? botId;
}

export function stateLabel(state: string): string {
  const key = `state.${state}` as MessageKey;
  const known: Record<string, MessageKey> = {
    working: "state.working",
    waiting: "state.waiting",
    error: "state.error",
    pause: "state.pause",
    idle: "state.idle",
    done: "state.done",
  };
  return t(known[state] ?? key);
}

function renderEntry(e: ActivityEntry): HTMLLIElement {
  const li = document.createElement("li");
  const time = document.createElement("time");
  time.dateTime = new Date(e.at).toISOString();
  time.textContent = formatActivityTime(e.at);
  const bot = document.createElement("span");
  bot.className = "act-bot";
  const dot = document.createElement("span");
  dot.className = statusDotClass(e.state);
  dot.setAttribute("aria-hidden", "true");
  const srState = document.createElement("span");
  srState.className = "sr-only";
  srState.textContent = `${stateLabel(e.state)} `;
  bot.appendChild(dot);
  bot.appendChild(srState);
  bot.appendChild(document.createTextNode(botLabel(e.botId)));
  const txt = document.createElement("span");
  txt.className = "act-text";
  txt.textContent = e.text || stateLabel(e.state);
  li.appendChild(time);
  li.appendChild(bot);
  li.appendChild(txt);
  return li;
}

/** DOM binding for the recent-activity list. */
export function createActivityFeed(list: HTMLElement): ActivityFeed {
  const log = createActivityLog();

  function render() {
    list.replaceChildren(...log.entries().map(renderEntry));
  }

  return {
    record(botId, state, text, at) {
      if (log.record(botId, state, text, at)) render();
    },
    forBot(botId, limit = 5) {
      return log.forBot(botId, limit);
    },
    rerender: render,
    clear() {
      log.clear();
      render();
    },
  };
}
