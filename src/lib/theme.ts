import { Capacitor, registerPlugin } from "@capacitor/core";

/** App look. "kids" = the playful default design, "teal" = Byttebordet (teal + yellow). */
export type AppTheme = "kids" | "teal";

export const THEMES: { id: AppTheme; name: string; description: string; swatches: string[] }[] = [
  { id: "kids", name: "Lekebutikk", description: "Lys og leken: blått, solgult og pastell", swatches: ["#FFFDFA", "#3462F6", "#FFDA62", "#81B5F1"] },
  { id: "teal", name: "Byttebordet", description: "Rolig: dyp grønnblå, gul og papirfarge", swatches: ["#F4F1E8", "#0E3B43", "#FFD23F", "#9FE3C9"] },
];

const KEY = "lekebytte-theme";
const listeners = new Set<(t: AppTheme) => void>();

// @capacitor/status-bar is in package.json for the native build; reached via registerPlugin.
const StatusBar = registerPlugin<{ setStyle(o: { style: "DARK" | "LIGHT" }): Promise<void> }>("StatusBar");

export function getTheme(): AppTheme {
  try {
    return localStorage.getItem(KEY) === "teal" ? "teal" : "kids";
  } catch {
    return "kids";
  }
}

export function applyTheme(theme: AppTheme = getTheme()) {
  document.documentElement.classList.toggle("theme-teal", theme === "teal");
  const color = theme === "teal" ? "#0E3B43" : "#FFFDFA";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
  if (Capacitor.isNativePlatform()) {
    // DARK = light text (for the teal header), LIGHT = dark text (for the light header)
    StatusBar.setStyle({ style: theme === "teal" ? "DARK" : "LIGHT" }).catch(() => {});
  }
}

export function setTheme(theme: AppTheme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* private mode */
  }
  applyTheme(theme);
  listeners.forEach((l) => l(theme));
}

export function onThemeChange(cb: (t: AppTheme) => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
