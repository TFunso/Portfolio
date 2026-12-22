/** Display settings, kept on the device. Shared by the settings page and the pre-paint script. */
export interface DisplaySettings {
  theme: "system" | "light" | "dark";
  text: "normal" | "large";
  motion: "system" | "reduce" | "full";
  sound: boolean;
}

export const SETTINGS_KEY = "bqm-settings";
export const DEFAULT_DISPLAY: DisplaySettings = { theme: "system", text: "normal", motion: "system", sound: false };

export function readDisplay(): DisplaySettings {
  if (typeof window === "undefined") return DEFAULT_DISPLAY;
  try {
    return { ...DEFAULT_DISPLAY, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}") };
  } catch {
    return DEFAULT_DISPLAY;
  }
}

export function applyDisplay(s: DisplaySettings) {
  const html = document.documentElement;
  const dark = s.theme === "dark" || (s.theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  html.classList.toggle("dark", dark);
  html.dataset.text = s.text;
  if (s.motion === "system") delete html.dataset.motion;
  else html.dataset.motion = s.motion;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", dark ? "#0B1222" : "#14213D");
}

export function saveDisplay(s: DisplaySettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  applyDisplay(s);
  window.dispatchEvent(new Event("bqm-settings"));
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  const s = readDisplay();
  if (s.motion === "reduce") return true;
  if (s.motion === "full") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Runs inline in <head> before first paint. Must stay self-contained (no imports). */
export const PREPAINT_SCRIPT = `(function(){try{var s=JSON.parse(localStorage.getItem("${SETTINGS_KEY}")||"{}");var h=document.documentElement;var d=s.theme==="dark"||((!s.theme||s.theme==="system")&&matchMedia("(prefers-color-scheme: dark)").matches);if(d)h.classList.add("dark");h.dataset.text=s.text||"normal";if(s.motion&&s.motion!=="system")h.dataset.motion=s.motion;}catch(e){}})();`;
