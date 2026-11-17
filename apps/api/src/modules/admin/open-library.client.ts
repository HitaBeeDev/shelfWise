import { Injectable } from "@nestjs/common";

import { AppConfig } from "../../config/config.module.js";

const BASE = "https://openlibrary.org";
/** An admin is waiting on the form: give up rather than hang. */
const TIMEOUT_MS = 6_000;

/** Open Library didn't answer, or answered with an error (not "no such book"). */
export class OpenLibraryUnavailableError extends Error {}

/**
 * The API's only door to Open Library (docs/DATA_SOURCES.md): one GET, identified with a
 * User-Agent (+ contact email when OPEN_LIBRARY_CONTACT_EMAIL is set), with a timeout.
 * Kept apart from the lookup so tests can replace the network and nothing else.
 */
@Injectable()
export class OpenLibraryClient {
  private readonly userAgent: string;

  constructor(config: AppConfig) {
    const contact = config.env.OPEN_LIBRARY_CONTACT_EMAIL;
    this.userAgent = `Shelfwise/0.1 (+https://github.com/HitaBeeDev/book-shop${contact ? `; ${contact}` : ""})`;
  }

  /** JSON at `path`, or null for a 404. Throws OpenLibraryUnavailableError otherwise. */
  async getJson(path: string): Promise<unknown> {
    let res: Response;
    try {
      res = await fetch(`${BASE}${path}`, {
        headers: { "User-Agent": this.userAgent, Accept: "application/json" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        redirect: "follow",
      });
    } catch (error) {
      throw new OpenLibraryUnavailableError(`Open Library unreachable: ${String(error)}`);
    }
    if (res.status === 404) return null;
    if (!res.ok) throw new OpenLibraryUnavailableError(`Open Library answered ${res.status}`);
    try {
      return await res.json();
    } catch {
      throw new OpenLibraryUnavailableError("Open Library sent something that isn't JSON");
    }
  }
}
