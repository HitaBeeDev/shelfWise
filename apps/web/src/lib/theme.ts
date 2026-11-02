export type ThemePreference = "system" | "light" | "dark";

export const THEME_STORAGE_KEY = "shelfwise:theme";

/**
 * Runs inline in <head> before first paint. "System" needs no script (the CSS media
 * query handles it); this only applies an explicit light/dark choice, so a stored
 * preference never flashes the wrong theme.
 */
export const themeInitScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(t==="light"||t==="dark")document.documentElement.dataset.theme=t;}catch(e){}})();`;
