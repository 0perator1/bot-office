import { getLang, t } from "../i18n";
import { TEAM, type BotId } from "../team";
import { formatDuration, type TimelineSegment, type TimelineState, type TimelineStore } from "./timeline";

const STATE_LABEL_KEY: Record<
  TimelineState,
  | "timeline.legendWorking"
  | "timeline.legendWaiting"
  | "timeline.legendPause"
  | "timeline.legendError"
  | "timeline.legendIdle"
> = {
  working: "timeline.legendWorking",
  waiting: "timeline.legendWaiting",
  pause: "timeline.legendPause",
  error: "timeline.legendError",
  idle: "timeline.legendIdle",
};

function formatClock(ms: number): string {
  const d = new Date(ms);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

/** Render a single bot's 24h bar segments into a track element. */
export function renderTimelineTrack(track: HTMLElement, segments: readonly TimelineSegment[]) {
  const nodes: HTMLElement[] = [];
  for (const seg of segments) {
    if (seg.widthPct <= 0) continue;
    const span = document.createElement("span");
    span.className = `timeline-seg timeline-${seg.state}`;
    span.style.left = `${seg.leftPct.toFixed(3)}%`;
    span.style.width = `${Math.max(0.4, seg.widthPct).toFixed(3)}%`;
    const label = `${t(STATE_LABEL_KEY[seg.state])} ${formatClock(seg.startMs)}–${formatClock(seg.endMs)}`;
    span.title = label;
    nodes.push(span);
  }
  track.replaceChildren(...nodes);
}

/** Compact summary string for a bot's active states today (e.g. "Working 2h 15m · Break 20m"). */
export function formatTimelineSummary(store: TimelineStore, botId: string, now = Date.now()): string {
  const lang = getLang();
  const totals = store.getTotals(botId, now);
  const parts: string[] = [];
  for (const st of ["working", "waiting", "pause", "error"] as const) {
    if (totals[st] >= 60_000) {
      parts.push(`${t(STATE_LABEL_KEY[st])} ${formatDuration(totals[st], lang)}`);
    }
  }
  if (parts.length === 0) {
    return `${t("timeline.legendIdle")} ${formatDuration(totals.idle, lang)}`;
  }
  return parts.join(" · ");
}

export interface TimelinePanelApi {
  render(now?: number, selectedBotId?: BotId | null): void;
}

/** Collapsible per-bot daily timeline list in the side column. */
export function createTimelinePanel(
  listEl: HTMLElement,
  store: TimelineStore,
  onSelectBot: (botId: BotId, trigger: HTMLElement) => void,
): TimelinePanelApi {
  const rowMap = new Map<BotId, { btn: HTMLButtonElement; track: HTMLDivElement }>();

  for (const member of TEAM) {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "timeline-row";
    btn.dataset.bot = member.id;
    const name = document.createElement("span");
    name.className = "timeline-bot";
    name.textContent = member.label;
    const track = document.createElement("div");
    track.className = "timeline-track";
    track.setAttribute("aria-hidden", "true");
    btn.appendChild(name);
    btn.appendChild(track);
    btn.addEventListener("click", () => onSelectBot(member.id, btn));
    li.appendChild(btn);
    listEl.appendChild(li);
    rowMap.set(member.id, { btn, track });
  }

  return {
    render(now = Date.now(), selectedBotId = null) {
      for (const member of TEAM) {
        const entry = rowMap.get(member.id);
        if (!entry) continue;
        const segs = store.getSegments(member.id, now);
        renderTimelineTrack(entry.track, segs);
        const summary = formatTimelineSummary(store, member.id, now);
        entry.btn.setAttribute("aria-label", `${member.label}: ${summary}`);
        entry.btn.classList.toggle("selected", selectedBotId === member.id);
      }
    },
  };
}
