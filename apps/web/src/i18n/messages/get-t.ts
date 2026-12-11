import type { Locale } from "../config/config.types";
import { MessageKey, Vars } from "./messages.types";
import { translate } from "./translate";

/** For server code that knows its language (metadata, emails, route handlers). */
export const getT =
  (lang: Locale) =>
  (key: MessageKey, vars?: Vars): string =>
    translate(lang, key, vars);
