/** Small EN/DE i18n module. English is the default; the choice is stored in localStorage. */
export type Lang = "en" | "de";
export const LANG_STORAGE_KEY = "bot-office-lang";
export const DEFAULT_LANG: Lang = "en";

const EN = {
  "doc.title": "My Bots",
  "brand.accent": "My",
  "brand.rest": "Bots",
  "login.protected": "Password protected.",
  "login.password": "Password",
  "login.submit": "Enter",
  "login.wrong": "Wrong password",
  "live.asOf": "LIVE · as of {time}",
  "live.demo": "DEMO · simulated activity",
  "live.loading": "LIVE · …",
  "counts.working": "{n} working",
  "counts.waiting": "{n} waiting for you",
  "counts.idle": "{n} idle",
  "counts.pause": "{n} on break",
  "counts.error": "{n} error",
  "feed.warn": "Feed quiet / warning",
  "feed.quiet": "Feed quiet for ≥45 min",
  "feed.error": "Feed error",
  "canvas.label": "Isometric 3D office showing the current status of the bots",
  "sim.badge": "Simulation",
  "sim.start": "Simulate",
  "sim.stop": "Stop",
  "theme.toNight": "Night",
  "theme.toDay": "Day",
  "theme.label": "Switch between day and night lighting",
  "lang.switchTo": "DE",
  "lang.label": "Switch language to German",
  "usage.title": "Weekly usage",
  "usage.none": "no data yet",
  "usage.left": "{n}% left",
  "usage.reset": "Reset {value}",
  "usage.asOf": "as of {stamp}",
  "usage.demo": "Demo data",
  "demo.summary": "Try the demo controls",
  "demo.bot": "Bot",
  "demo.status": "Status",
  "demo.text": "Text",
  "demo.placeholder": "e.g. Checking build",
  "demo.set": "Set",
  "demo.autoStart": "Start auto-demo",
  "demo.autoPause": "Pause auto-demo",
  "demo.reset": "Reset",
  "demo.paused": "Auto-demo paused.",
  "demo.running": "Auto-demo running.",
  "demo.resetDone": "Reset: all bots are idle.",
  "state.working": "Working",
  "state.waiting": "Waiting for you",
  "state.error": "Error",
  "state.pause": "On break",
  "state.idle": "Idle",
  "state.done": "Done",
  "bubble.working": "Working …",
  "bubble.waiting": "Waiting …",
  "bubble.error": "Error",
  "bubble.pause": "Break",
  "dept.Leitung": "Management",
  "dept.Poststelle": "Mail room",
  "dept.Research": "Research",
  "dept.Haustechnik": "Facilities",
  "dept.Netzwerk": "Network",
  "dept.Atelier": "Studio",
  "dept.Werkstatt": "Workshop",
  "dept.Updates": "Updates",
  "dept.Sekretariat": "Secretariat",
  "dept.Entwicklung": "Development",
  "err.agent und state erforderlich": "agent and state are required",
  "err.ungültiger state": "invalid state",
  "err.ungültiger Body": "invalid body",
  "room.lead": "Leadership",
  "room.atelier": "Studio",
  "room.hq": "HQ",
  "room.network": "Network",
  "room.free-1": "Updates",
  "room.free-2": "Secretariat",
  "room.mail": "Mail room",
  "room.research": "Research",
  "room.home": "Facilities",
  "room.kitchen": "Kitchen",
  "room.lounge-l": "Lounge",
  "room.meeting": "Meeting room",
  "room.workshop": "Workshop",
  "room.free-3": "Development",
  "scene.plaqueOffice": "OFFICE",
  "scene.quota": "Quota",
  "scene.statusTitle": "Status",
  "activity.title": "Recent activity",
  "activity.empty": "No activity yet",
  "shortcuts.openLabel": "Keyboard shortcuts (?)",
  "shortcuts.title": "Keyboard shortcuts",
  "shortcuts.close": "Close keyboard shortcuts",
  "shortcuts.theme": "Toggle day / night lighting",
  "shortcuts.lang": "Switch language (EN / DE)",
  "shortcuts.sim": "Start / stop simulation",
  "shortcuts.activity": "Toggle recent activity",
  "shortcuts.demo": "Toggle demo controls",
  "shortcuts.help": "Show / hide this help",
  "shortcuts.timeline": "Toggle daily timeline",
  "shortcuts.esc": "Close dialog / detail card",
  "detail.close": "Close bot details",
  "detail.role": "Role",
  "detail.status": "Status",
  "detail.since": "Updated {time}",
  "detail.timeline": "Today's timeline",
  "detail.activity": "Recent activity",
  "detail.noActivity": "No activity yet",
  "detail.openBot": "Open details for {name}",
  "timeline.title": "Daily timeline",
  "timeline.legendWorking": "Working",
  "timeline.legendWaiting": "Waiting",
  "timeline.legendPause": "Break",
  "timeline.legendError": "Error",
  "timeline.legendIdle": "Idle",
} as const;

export type MessageKey = keyof typeof EN;

const DE: Record<MessageKey, string> = {
  "doc.title": "Meine Bots",
  "brand.accent": "Meine",
  "brand.rest": "Bots",
  "login.protected": "Passwortgeschützt.",
  "login.password": "Passwort",
  "login.submit": "Eintreten",
  "login.wrong": "Falsches Passwort",
  "live.asOf": "LIVE · Stand {time}",
  "live.demo": "DEMO · simulierte Aktivität",
  "live.loading": "LIVE · …",
  "counts.working": "{n} arbeiten",
  "counts.waiting": "{n} warten auf dich",
  "counts.idle": "{n} frei",
  "counts.pause": "{n} Pause",
  "counts.error": "{n} Fehler",
  "feed.warn": "Feed still / Warnung",
  "feed.quiet": "Feed seit ≥45 Min. still",
  "feed.error": "Feed-Fehler",
  "canvas.label": "Isometrisches 3D-Büro mit dem aktuellen Status der Bots",
  "sim.badge": "Simulation",
  "sim.start": "Simulieren",
  "sim.stop": "Stoppen",
  "theme.toNight": "Nacht",
  "theme.toDay": "Tag",
  "theme.label": "Zwischen Tag- und Nachtbeleuchtung wechseln",
  "lang.switchTo": "EN",
  "lang.label": "Sprache auf Englisch umstellen",
  "usage.title": "Wochen-Nutzung",
  "usage.none": "noch keine Daten",
  "usage.left": "{n} % übrig",
  "usage.reset": "Reset {value}",
  "usage.asOf": "Stand {stamp} Uhr",
  "usage.demo": "Demo-Daten",
  "demo.summary": "Demo-Steuerung ausprobieren",
  "demo.bot": "Bot",
  "demo.status": "Status",
  "demo.text": "Text",
  "demo.placeholder": "z. B. Prüft Build",
  "demo.set": "Setzen",
  "demo.autoStart": "Auto-Demo starten",
  "demo.autoPause": "Auto-Demo pausieren",
  "demo.reset": "Zurücksetzen",
  "demo.paused": "Auto-Demo pausiert.",
  "demo.running": "Auto-Demo läuft.",
  "demo.resetDone": "Zurückgesetzt: alle Bots sind frei.",
  "state.working": "Arbeitet",
  "state.waiting": "Wartet auf dich",
  "state.error": "Fehler",
  "state.pause": "Pause",
  "state.idle": "Frei",
  "state.done": "Fertig",
  "bubble.working": "Arbeitet …",
  "bubble.waiting": "Wartet …",
  "bubble.error": "Fehler",
  "bubble.pause": "Pause",
  "dept.Leitung": "Leitung",
  "dept.Poststelle": "Poststelle",
  "dept.Research": "Research",
  "dept.Haustechnik": "Haustechnik",
  "dept.Netzwerk": "Netzwerk",
  "dept.Atelier": "Atelier",
  "dept.Werkstatt": "Werkstatt",
  "dept.Updates": "Updates",
  "dept.Sekretariat": "Sekretariat",
  "dept.Entwicklung": "Entwicklung",
  "err.agent und state erforderlich": "agent und state erforderlich",
  "err.ungültiger state": "ungültiger state",
  "err.ungültiger Body": "ungültiger Body",
  "room.lead": "Leitung",
  "room.atelier": "Atelier",
  "room.hq": "HQ",
  "room.network": "Netzwerk",
  "room.free-1": "Updates",
  "room.free-2": "Sekretariat",
  "room.mail": "Poststelle",
  "room.research": "Recherche",
  "room.home": "Haustechnik",
  "room.kitchen": "Küche",
  "room.lounge-l": "Lounge",
  "room.meeting": "Besprechung",
  "room.workshop": "Werkstatt",
  "room.free-3": "Entwicklung",
  "scene.plaqueOffice": "BÜRO",
  "scene.quota": "Kontingent",
  "scene.statusTitle": "Status",
  "activity.title": "Letzte Aktivität",
  "activity.empty": "Noch keine Aktivität",
  "shortcuts.openLabel": "Tastenkürzel (?)",
  "shortcuts.title": "Tastenkürzel",
  "shortcuts.close": "Tastenkürzel schließen",
  "shortcuts.theme": "Tag- / Nachtbeleuchtung umschalten",
  "shortcuts.lang": "Sprache wechseln (EN / DE)",
  "shortcuts.sim": "Simulation starten / stoppen",
  "shortcuts.activity": "Letzte Aktivität ein- / ausklappen",
  "shortcuts.demo": "Demo-Steuerung ein- / ausklappen",
  "shortcuts.help": "Diese Hilfe ein- / ausblenden",
  "shortcuts.timeline": "Tageszeitleiste ein- / ausklappen",
  "shortcuts.esc": "Dialog / Detailkarte schließen",
  "detail.close": "Bot-Details schließen",
  "detail.role": "Rolle",
  "detail.status": "Status",
  "detail.since": "Seit {time}",
  "detail.timeline": "Heutige Zeitleiste",
  "detail.activity": "Letzte Aktivitäten",
  "detail.noActivity": "Noch keine Aktivitäten",
  "detail.openBot": "Details für {name} öffnen",
  "timeline.title": "Tageszeitleiste",
  "timeline.legendWorking": "Arbeitet",
  "timeline.legendWaiting": "Wartet",
  "timeline.legendPause": "Pause",
  "timeline.legendError": "Fehler",
  "timeline.legendIdle": "Bereit",
};

export const MESSAGES: Record<Lang, Record<MessageKey, string>> = { en: EN, de: DE };

/** Simulated demo texts per bot (bubbles in the auto-demo). */
export const SIM_LINES: Record<Lang, Record<string, string[]>> = {
  en: {
    Jarvis: ["Planning the day", "Checking handover", "Coordinating the team"],
    Postfach: ["Checking inbox", "Sorting mail", "Flagging urgent items"],
    Recherche: ["Finding sources", "Comparing prices", "Writing a summary"],
    SmartHome: ["Reading sensors", "Checking automations", "Device status"],
    Netzwerk: ["Checking clients", "Looking at Wi-Fi", "Reading device overview"],
    Bilder: ["Sketching a motif", "Rendering a variant", "Preparing export"],
    "3D Druck": ["Printing a model", "Checking a layer", "Changing filament"],
    Update: ["Checking patches", "Rolling out an update", "Checking versions"],
    Sekretärin: ["Filing documents", "Drafting a letter", "Reviewing documents"],
    Entwicklung: ["Writing code", "Fixing a bug", "Checking the build"],
  },
  de: {
    Jarvis: ["Plant den Tag", "Prüft Übergabe", "Koordiniert Team"],
    Postfach: ["Prüft Posteingang", "Sortiert Mails", "Markiert Dringendes"],
    Recherche: ["Sucht Quellen", "Vergleicht Preise", "Schreibt Kurzfassung"],
    SmartHome: ["Liest Sensoren", "Prüft Automationen", "Status der Geräte"],
    Netzwerk: ["Prüft Clients", "Schaut auf WLAN", "Liest Geräteübersicht"],
    Bilder: ["Skizziert Motiv", "Rendert Variante", "Bereitet Export vor"],
    "3D Druck": ["Druckt Modell", "Prüft Schicht", "Wechselt Filament"],
    Update: ["Prüft Patches", "Spielt Update ein", "Prüft Versionen"],
    Sekretärin: ["Sortiert Akten", "Bereitet Schreiben vor", "Prüft Dokumente"],
    Entwicklung: ["Schreibt Code", "Behebt Fehler", "Prüft Build"],
  },
};

export const SIM_TEXT: Record<
  Lang,
  Record<"handoffOut" | "handoffIn" | "connCheck" | "coffee" | "needsApproval" | "shortBreak", string>
> = {
  en: {
    handoffOut: "Handing over to lead",
    handoffIn: "Taking over the handover",
    connCheck: "Quick connection check",
    coffee: "Coffee break",
    needsApproval: "Waiting for approval",
    shortBreak: "Short break",
  },
  de: {
    handoffOut: "Übergabe an Leitung",
    handoffIn: "Nimmt Übergabe entgegen",
    connCheck: "Kurzer Verbindungscheck",
    coffee: "Kaffeepause",
    needsApproval: "Wartet auf Freigabe",
    shortBreak: "kurze Pause",
  },
};

export function isLang(value: unknown): value is Lang {
  return value === "en" || value === "de";
}

/** A saved valid choice wins; everything else falls back to English. */
export function resolveLang(saved: string | null | undefined): Lang {
  return isLang(saved) ? saved : DEFAULT_LANG;
}

export function interpolate(template: string, vars: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

export function translate(lang: Lang, key: MessageKey, vars?: Record<string, string | number>): string {
  return interpolate(MESSAGES[lang][key], vars);
}

let current: Lang = DEFAULT_LANG;
const listeners = new Set<(lang: Lang) => void>();

export function getLang(): Lang {
  return current;
}

export function t(key: MessageKey, vars?: Record<string, string | number>): string {
  return translate(current, key, vars);
}

/** Locale for number/date formatting. */
export function getLocale(): string {
  return current === "de" ? "de-DE" : "en-GB";
}

export function onLangChange(fn: (lang: Lang) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function readStored(): string | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage.getItem(LANG_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStored(lang: Lang) {
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    /* storage may be unavailable (private mode) */
  }
}

/** Fill `data-i18n` (text) and `data-i18n-attr="attr:key;attr2:key2"` (attributes), set <html lang> and the title. */
export function applyStaticTexts(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n as MessageKey);
  });
  root.querySelectorAll<HTMLElement>("[data-i18n-attr]").forEach((el) => {
    for (const pair of (el.dataset.i18nAttr ?? "").split(";")) {
      const [attr, key] = pair.split(":").map((s) => s.trim());
      if (attr && key) el.setAttribute(attr, t(key as MessageKey));
    }
  });
  document.documentElement.lang = current;
  document.title = t("doc.title");
}

export function setLang(lang: Lang, opts: { persist?: boolean } = {}) {
  const changed = lang !== current;
  current = lang;
  if (opts.persist !== false) writeStored(lang);
  if (typeof document !== "undefined") applyStaticTexts();
  if (changed) for (const fn of listeners) fn(lang);
}

/** Language on load: a valid shared-link value wins over localStorage, which wins over the default. */
export function initLang(override?: string | null): Lang {
  setLang(isLang(override) ? override : resolveLang(readStored()), { persist: false });
  return current;
}

export function toggleLang(lang: Lang): Lang {
  return lang === "en" ? "de" : "en";
}

export function translateDepartment(department: string, lang: Lang = current): string {
  const key = `dept.${department}` as MessageKey;
  return key in MESSAGES[lang] ? translate(lang, key) : department;
}

/** Local validation errors from `parseStatusUpdate` are German API strings; show them in the UI language. */
export function translateApiError(message: string, lang: Lang = current): string {
  const key = `err.${message}` as MessageKey;
  return key in MESSAGES[lang] ? translate(lang, key) : message;
}
