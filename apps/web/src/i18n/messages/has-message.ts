import { dictionaries } from "./messages.constants";
import { MessageKey } from "./messages.types";

/** True when `key` names a message (for keys built at runtime, like `genre.${slug}`). */
export const hasMessage = (key: string): key is MessageKey => key in dictionaries.en;
