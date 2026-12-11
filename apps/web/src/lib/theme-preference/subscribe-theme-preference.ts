import { themeListeners } from "./theme-listeners";

export function subscribeThemePreference(listener: () => void) {
  themeListeners.add(listener);
  return () => {
    themeListeners.delete(listener);
  };
}
