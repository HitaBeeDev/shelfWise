import { en } from "./en";
import { getT } from "./get-t";
import { areas } from "./messages.constants";

export type MessageKey = keyof typeof en | keyof typeof areas;

/** The home page and site chrome dictionary (en.ts / de.ts): every English key, translated. */
export type Messages = Record<keyof typeof en, string>;

export type Vars = Record<string, string | number>;

export type TFunction = ReturnType<typeof getT>;
