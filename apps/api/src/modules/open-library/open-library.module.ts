import { Module } from "@nestjs/common";

import { LiveCatalogService } from "./live-catalog.service.js";
import { OpenLibraryClient } from "./open-library.client.js";
import { OpenLibraryProvider } from "./open-library.provider.js";
import { OpenLibraryRateLimiter } from "./rate-limit.js";
import { BroadShelfClassifier } from "./shelve.js";

/**
 * Open Library, the shop's only external book source (docs/DECISIONS.md D11): the HTTP
 * client with the deployment-wide rate limit, the BookProvider (search, editions, works,
 * cached), and the live catalog that turns discovered books into shop books.
 *
 * Contract routes: none of its own; used by the catalog, search and admin modules.
 */
@Module({
  providers: [
    OpenLibraryRateLimiter,
    OpenLibraryClient,
    OpenLibraryProvider,
    LiveCatalogService,
    BroadShelfClassifier,
  ],
  exports: [OpenLibraryClient, OpenLibraryProvider, LiveCatalogService],
})
export class OpenLibraryModule {}
