/** Goodreads writes dates as 2024/05/01. */
export const slashDate = (d: string | null) => (d ? d.replaceAll("-", "/") : "");
