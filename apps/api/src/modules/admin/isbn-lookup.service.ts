import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import {
  bookInputSchema,
  cleanIsbn,
  isbn10To13,
  type IsbnLookupResponse,
  isValidIsbn10,
  isValidIsbn13,
} from "@shelfwise/shared";

import { RedisService } from "../../redis/redis.service.js";
import { descriptionOf } from "../open-library/normalize.js";
import {
  OpenLibraryClient,
  OpenLibraryUnavailableError,
} from "../open-library/open-library.client.js";

export { descriptionOf };

/** Short because Redis runs `noeviction`. */
const FOUND_TTL_SECONDS = 3_600;
const MISSING_TTL_SECONDS = 600;
const cacheKey = (isbn: string) => `isbn-lookup:v1:${isbn}`;

interface EditionDetails {
  title?: unknown;
  subtitle?: unknown;
  number_of_pages?: unknown;
  publish_date?: unknown;
  publishers?: unknown;
  covers?: unknown;
  authors?: { name?: unknown }[];
  description?: unknown;
  works?: { key?: unknown }[];
}

/**
 * "Fill from ISBN". At most three Open Library requests per ISBN, then cached. Fields that
 * fail the form's own rules ("c1999", a 9,999-page count) are left out for the admin to fill.
 */
@Injectable()
export class IsbnLookupService {
  private readonly log = new Logger("IsbnLookup");

  constructor(
    private readonly openLibrary: OpenLibraryClient,
    private readonly redis: RedisService,
  ) {}

  async lookup(raw: string): Promise<IsbnLookupResponse> {
    const isbn = toIsbn13(raw);
    if (!isbn) throw new BadRequestException("That isn't a valid ISBN-10 or ISBN-13.");

    const cached = await this.cached(isbn);
    const result = cached !== undefined ? cached : await this.fetchAndCache(isbn);
    if (!result) throw new NotFoundException("Open Library has no edition with this ISBN.");
    return result;
  }

  private async fetchAndCache(isbn: string): Promise<IsbnLookupResponse | null> {
    let result: IsbnLookupResponse | null;
    try {
      result = await this.fetch(isbn);
    } catch (error) {
      if (!(error instanceof OpenLibraryUnavailableError)) throw error;
      this.log.warn(`${isbn}: ${error.message}`);
      throw new BadGatewayException("Open Library didn't answer. Try again in a moment.");
    }
    await this.store(isbn, result);
    return result;
  }

  private async fetch(isbn: string): Promise<IsbnLookupResponse | null> {
    const body = (await this.openLibrary.getJson(
      `/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=details`,
    )) as Record<string, { details?: EditionDetails }> | null;
    const details = body?.[`ISBN:${isbn}`]?.details;
    if (!details) return null;

    let description = descriptionOf(details.description);
    const workKey = details.works?.[0]?.key;
    if (!description && typeof workKey === "string" && /^\/works\/OL\d+W$/.test(workKey)) {
      const work = (await this.openLibrary.getJson(`${workKey}.json`)) as {
        description?: unknown;
      } | null;
      description = descriptionOf(work?.description);
    }

    let authorNames = names(details.authors?.map((a) => a.name));
    if (authorNames.length === 0) {
      const search = (await this.openLibrary.getJson(
        `/search.json?isbn=${isbn}&fields=author_name&limit=1`,
      )) as { docs?: { author_name?: unknown[] }[] } | null;
      authorNames = names(search?.docs?.[0]?.author_name);
    }

    return toLookup(details, description, authorNames);
  }

  /** Null is a known miss; undefined means not cached. */
  private async cached(isbn: string): Promise<IsbnLookupResponse | null | undefined> {
    if (!this.redis.isReady) return undefined;
    try {
      const value = await this.redis.get(cacheKey(isbn));
      return value === null ? undefined : (JSON.parse(value) as IsbnLookupResponse | null);
    } catch {
      return undefined; // fall back to asking Open Library
    }
  }

  private async store(isbn: string, result: IsbnLookupResponse | null): Promise<void> {
    if (!this.redis.isReady) return;
    const ttl = result ? FOUND_TTL_SECONDS : MISSING_TTL_SECONDS;
    await this.redis.set(cacheKey(isbn), JSON.stringify(result), "EX", ttl).catch(() => undefined);
  }
}

export function toIsbn13(raw: string): string | null {
  const isbn = cleanIsbn(raw);
  if (isValidIsbn13(isbn)) return isbn;
  if (isValidIsbn10(isbn)) return isbn10To13(isbn);
  return null;
}

const fields = bookInputSchema.shape;
const valid = <T>(
  schema: { safeParse: (v: unknown) => { success: boolean; data?: T } },
  v: unknown,
) => {
  const parsed = schema.safeParse(v);
  return parsed.success ? parsed.data : undefined;
};

export function toLookup(
  details: EditionDetails,
  description: string | undefined,
  authorNames: string[],
): IsbnLookupResponse {
  const date = typeof details.publish_date === "string" ? details.publish_date : "";
  const year = /\b(1[4-9]\d\d|20\d\d)\b/.exec(date)?.[1];
  const publisher: unknown = Array.isArray(details.publishers) ? details.publishers[0] : undefined;
  const cover: unknown = Array.isArray(details.covers)
    ? (details.covers as unknown[]).find((c) => typeof c === "number" && c > 0)
    : undefined;
  const result: IsbnLookupResponse = {
    title: valid(fields.title, details.title),
    subtitle: valid(fields.subtitle, details.subtitle),
    pages: valid(fields.pages, details.number_of_pages),
    publishedYear: valid(fields.publishedYear, year ? Number(year) : undefined),
    publisher: valid(fields.publisher, typeof publisher === "string" ? publisher : undefined),
    coverId: valid(fields.coverId, cover),
    authorNames,
    description: valid(fields.description, description),
  };
  return Object.fromEntries(
    Object.entries(result).filter(([, v]) => v !== undefined),
  ) as IsbnLookupResponse;
}

function names(raw: unknown[] | undefined): string[] {
  const out: string[] = [];
  for (const name of raw ?? []) {
    if (typeof name !== "string") continue;
    const trimmed = name.trim();
    if (trimmed && !out.some((n) => n.toLowerCase() === trimmed.toLowerCase())) out.push(trimmed);
  }
  return out;
}
