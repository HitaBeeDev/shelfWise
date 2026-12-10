import { Module } from "@nestjs/common";

import { LiveCatalogService } from "./live-catalog.service.js";
import { AuthorGenreShelving } from "./live-catalog/author-genre-shelving.service.js";
import { LiveBookEnricher } from "./live-catalog/live-book-enricher.service.js";
import { LiveBookStore } from "./live-catalog/live-book-store.service.js";
import { OpenLibraryClient } from "./open-library.client.js";
import { OpenLibraryProvider } from "./open-library.provider.js";
import { OpenLibraryAnswerCache } from "./provider/answer-cache.service.js";
import { OpenLibrarySearchPages } from "./provider/search-pages.service.js";
import { OpenLibraryRateLimiter } from "./rate-limit.js";
import { BroadShelfClassifier } from "./shelve.js";

@Module({
  providers: [
    OpenLibraryRateLimiter,
    OpenLibraryClient,
    OpenLibraryProvider,
    OpenLibrarySearchPages,
    OpenLibraryAnswerCache,
    LiveCatalogService,
    LiveBookStore,
    AuthorGenreShelving,
    LiveBookEnricher,
    BroadShelfClassifier,
  ],
  exports: [OpenLibraryClient, OpenLibraryProvider, LiveCatalogService, LiveBookEnricher],
})
export class OpenLibraryModule {}
