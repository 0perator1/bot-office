import { TEAM } from "../team";
import { onLangChange, t, translateApiError } from "../i18n";
import { stateLabel } from "./bubble";
import { DEMO_STATE_OPTIONS, STATUS_TEXT_MAX, type DemoOverrides } from "./demoControls";

export interface DemoPanelOptions {
  overrides: DemoOverrides;
  isAutoActive: () => boolean;
  startAuto: () => void;
  stopAuto: () => void;
  /** Re-apply the snapshot after a manual change. */
  refresh: () => void;
}

export interface DemoPanelApi {
  setAutoActive: (active: boolean) => void;
}

function byId<T>(id: string): T {
  return document.getElementById(id) as unknown as T;
}

/** Wires the (static) demo panel markup from index.html. Demo mode only. */
export function initDemoPanel(opts: DemoPanelOptions): DemoPanelApi {
  const panel = byId<HTMLDetailsElement>("demo-panel");
  const form = byId<HTMLFormElement>("demo-form");
  const agentSel = byId<HTMLSelectElement>("demo-agent");
  const stateSel = byId<HTMLSelectElement>("demo-state");
  const textInp = byId<HTMLInputElement>("demo-text");
  const autoBtn = byId<HTMLButtonElement>("demo-auto");
  const resetBtn = byId<HTMLButtonElement>("demo-reset");
  const msg = byId<HTMLParagraphElement>("demo-msg");

  for (const m of TEAM) agentSel.add(new Option(m.label, m.id));
  const fillStates = () => {
    const selected = stateSel.value;
    stateSel.options.length = 0;
    for (const s of DEMO_STATE_OPTIONS) stateSel.add(new Option(stateLabel(s.value), s.value));
    if (selected) stateSel.value = selected;
  };
  fillStates();
  textInp.maxLength = STATUS_TEXT_MAX;
  panel.hidden = false;
  // Open by default on wide screens; collapsed on phones so the scene stays visible.
  panel.open = window.matchMedia("(min-width: 900px)").matches;

  const say = (text: string, isError = false) => {
    msg.textContent = text;
    msg.classList.toggle("error", isError);
    msg.setAttribute("role", isError ? "alert" : "status");
  };

  let autoActive = false;
  const setAutoActive = (active: boolean) => {
    autoActive = active;
    autoBtn.textContent = active ? t("demo.autoPause") : t("demo.autoStart");
    autoBtn.setAttribute("aria-pressed", String(active));
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const res = opts.overrides.set(agentSel.value, stateSel.value, textInp.value);
    if (!res.ok) {
      say(translateApiError(res.error), true);
      return;
    }
    if (opts.isAutoActive()) opts.stopAuto();
    opts.refresh();
    const label = agentSel.selectedOptions[0]?.text ?? res.entry.agent;
    const status = stateSel.selectedOptions[0]?.text ?? res.entry.state;
    say(`${label}: ${status}${res.entry.text ? ` – „${res.entry.text}“` : ""}`);
  });

  autoBtn.addEventListener("click", () => {
    if (opts.isAutoActive()) {
      opts.stopAuto();
      say(t("demo.paused"));
    } else {
      opts.overrides.clear();
      opts.startAuto();
      say(t("demo.running"));
    }
  });

  resetBtn.addEventListener("click", () => {
    opts.overrides.clear();
    if (opts.isAutoActive()) opts.stopAuto();
    opts.refresh();
    textInp.value = "";
    say(t("demo.resetDone"));
  });

  setAutoActive(opts.isAutoActive());
  onLangChange(() => {
    fillStates();
    setAutoActive(autoActive);
    msg.textContent = "";
  });
  return { setAutoActive };
}
