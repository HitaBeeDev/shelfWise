import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import type { IsbnLookupResponse } from "@shelfwise/shared";

import { descriptionOf } from "../open-library/normalize/edition-text.js";
import { OpenLibraryClient } from "../open-library/open-library.client.js";
import { OpenLibraryUnavailableError } from "../open-library/open-library-errors.js";
import { IsbnLookupCache } from "./isbn-lookup/isbn-lookup-cache.js";
import { type EditionDetails, names, toIsbn13, toLookup } from "./isbn-lookup/isbn-lookup-form.js";

/**
 * "Fill from ISBN". At most three Open Library requests per ISBN, then cached. Fields that
 * fail the form's own rules ("c1999", a 9,999-page count) are left out for the admin to fill.
 */
@Injectable()
export class IsbnLookupService {
  private readonly log = new Logger("IsbnLookup");

  constructor(
    private readonly openLibrary: OpenLibraryClient,
    private readonly cache: IsbnLookupCache,
  ) {}

  async lookup(raw: string): Promise<IsbnLookupResponse> {
    const isbn = toIsbn13(raw);
    if (!isbn) throw new BadRequestException("That isn't a valid ISBN-10 or ISBN-13.");

    const cached = await this.cache.get(isbn);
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
    await this.cache.set(isbn, result);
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
}
