import { Module } from "@nestjs/common";

import { LiveCatalogService } from "./live-catalog.service.js";
import { OpenLibraryClient } from "./open-library.client.js";
import { OpenLibraryProvider } from "./open-library.provider.js";
import { OpenLibraryRateLimiter } from "./rate-limit.js";
import { BroadShelfClassifier } from "./shelve.js";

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
