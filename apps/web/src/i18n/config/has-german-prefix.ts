/** True for /de, /de/…, /de?…, /de#…. */
export const hasGermanPrefix = (path: string) => /^\/de(?:[/?#]|$)/.test(path);
