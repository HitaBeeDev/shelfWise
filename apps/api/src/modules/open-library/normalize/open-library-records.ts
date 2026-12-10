import type { ProviderBook } from "../book-provider.js";

export interface SearchDoc {
  key?: string;
  title?: string;
  author_name?: string[];
  author_key?: string[];
  first_publish_year?: number;
  subject?: string[];
  readinglog_count?: number;
  editions?: { docs?: SearchEdition[] };
}

export interface SearchEdition {
  key?: string;
  title?: string;
  subtitle?: string;
  isbn?: string[];
  language?: string[];
  publisher?: string[];
  publish_date?: string[];
  cover_i?: number;
  /** A string or a list, depending on the record. */
  format?: string | string[];
}

export interface EditionDetails {
  title?: unknown;
  subtitle?: unknown;
  physical_format?: unknown;
  number_of_pages?: unknown;
  pagination?: unknown;
  publish_date?: unknown;
  publishers?: unknown;
  languages?: { key?: unknown }[];
  covers?: unknown;
  description?: unknown;
  isbn_13?: unknown;
  authors?: { key?: unknown; name?: unknown }[];
  works?: { key?: unknown }[];
}

export type Normalized = { ok: true; book: ProviderBook } | { ok: false; reason: string };

/** A field check that failed: the result isn't shown, for this reason. */
export type Rejection = Extract<Normalized, { ok: false }>;

export const reject = (reason: string): Rejection => ({ ok: false, reason });

export const isRejection = (value: unknown): value is Rejection =>
  typeof value === "object" && value !== null && (value as { ok?: unknown }).ok === false;

export const str = (v: unknown): string | null =>
  typeof v === "string" && v.trim() ? v.trim() : null;
