import { SETTINGS_MOTION_CSS } from "./settings-motion-css";

/** `href` and `precedence` let React hoist the sheet and render it once per page. */
export function SettingsMotion() {
  return (
    <style href="account-settings" precedence="default">
      {SETTINGS_MOTION_CSS}
    </style>
  );
}
