export type DaylightMode = "day" | "night";

export interface DaylightPreset {
  background: number;
  hemiSky: number;
  hemiGround: number;
  hemi: number;
  sun: number;
  sunColor: number;
  fill: number;
  ambient: number;
  exposure: number;
}

export const DAYLIGHT_PRESETS: Record<DaylightMode, DaylightPreset> = {
  day: {
    background: 0x0b0e13,
    hemiSky: 0xfff7ea,
    hemiGround: 0xc5cdd6,
    hemi: 0.85,
    sun: 1.15,
    sunColor: 0xfff1d6,
    fill: 0.35,
    ambient: 0.28,
    exposure: 1.15,
  },
  night: {
    background: 0x05070b,
    hemiSky: 0x7f93c9,
    hemiGround: 0x1b2233,
    hemi: 0.55,
    sun: 0.25,
    sunColor: 0x9db4ff,
    fill: 0.2,
    ambient: 0.32,
    exposure: 1.0,
  },
};

export const DAYLIGHT_STORAGE_KEY = "bot-office-daylight";

export function isDaylightMode(value: unknown): value is DaylightMode {
  return value === "day" || value === "night";
}

/** Saved choice wins; otherwise the local hour decides (night from 19:00 to 06:59). */
export function resolveDaylight(saved: string | null | undefined, hour: number): DaylightMode {
  if (isDaylightMode(saved)) return saved;
  return hour >= 19 || hour < 7 ? "night" : "day";
}

export function toggleDaylight(mode: DaylightMode): DaylightMode {
  return mode === "day" ? "night" : "day";
}
