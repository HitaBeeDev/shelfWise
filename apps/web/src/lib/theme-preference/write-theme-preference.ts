import { THEME_STORAGE_KEY, type ThemePreference } from "@/lib/theme";

import { themeListeners } from "./theme-listeners";

export function writeThemePreference(pref: ThemePreference) {
  try {
    if (pref === "system") localStorage.removeItem(THEME_STORAGE_KEY);
    else localStorage.setItem(THEME_STORAGE_KEY, pref);
  } catch {
    // Private mode: the choice still applies for this page view.
  }
  if (pref === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = pref;
  for (const listener of themeListeners) listener();
}
