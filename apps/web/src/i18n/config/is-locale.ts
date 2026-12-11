import { Locale } from "./config.types";

export const isLocale = (value: unknown): value is Locale => value === "en" || value === "de";
