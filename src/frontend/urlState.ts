/** Shareable-link state: ?lang=en|de and ?theme=day|night. */

export type UrlLang = "en" | "de";
export type UrlTheme = "day" | "night";

export interface UrlState {
  lang?: UrlLang;
  theme?: UrlTheme;
}

export function parseUrlState(search: string): UrlState {
  const params = new URLSearchParams(search);
  const state: UrlState = {};
  const lang = params.get("lang");
  if (lang === "en" || lang === "de") state.lang = lang;
  const theme = params.get("theme");
  if (theme === "day" || theme === "night") state.theme = theme;
  return state;
}

/** Returns the URL with the given params set; all other params and the hash stay intact. */
export function buildUrl(href: string, patch: UrlState): string {
  const url = new URL(href);
  if (patch.lang) url.searchParams.set("lang", patch.lang);
  if (patch.theme) url.searchParams.set("theme", patch.theme);
  return url.pathname + url.search + url.hash;
}

/** Updates the address bar without a reload or a new history entry. */
export function syncUrl(patch: UrlState): void {
  try {
    history.replaceState(history.state, "", buildUrl(location.href, patch));
  } catch {
    /* ignore (sandboxed frames etc.) */
  }
}
