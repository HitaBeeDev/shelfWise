/**
 * An area dictionary: each key holds its English and German text side by side, so a
 * string can't be added in one language and forgotten in the other.
 * `{name}` marks a value filled in at runtime. German uses the du-form throughout.
 */
export type Pair = readonly [en: string, de: string];

export const area = <const T extends Record<string, Pair>>(messages: T): T => messages;
