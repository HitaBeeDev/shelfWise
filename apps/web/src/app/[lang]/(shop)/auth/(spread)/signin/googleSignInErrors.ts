import type { MessageKey } from "@/i18n/messages/messages.types";

/** The API's `?error=` after "Continue with Google". */
export const GOOGLE_SIGN_IN_ERRORS: ReadonlyMap<string, MessageKey> = new Map<string, MessageKey>([
  ["google", "google.error.google"],
  ["google-off", "google.error.google-off"],
  ["google-link", "google.error.google-link"],
  ["google-unverified", "google.error.google-unverified"],
]);
