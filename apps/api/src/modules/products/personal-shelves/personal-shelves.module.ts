import { Module } from "@nestjs/common";

import { EmbeddingSimilarity } from "./embedding-similarity.service.js";
import { MoreByAuthorsShelf } from "./more-by-authors.shelf.js";
import { NextInSeriesShelf } from "./next-in-series.shelf.js";
import { PersonalShelvesController } from "./personal-shelves.controller.js";
import { PersonalShelvesService } from "./personal-shelves.service.js";
import { PickedForYouShelf } from "./picked-for-you.shelf.js";
import { ReaderHistory } from "./reader-history.service.js";
import { ReaderSignals } from "./reader-signals.service.js";
import { SimilarToViewedShelf } from "./similar-to-viewed.shelf.js";

/** "For you" shelves on the home page, from a reader's purchases, ratings and views. */
@Module({
  controllers: [PersonalShelvesController],
  providers: [
    PersonalShelvesService,
    ReaderHistory,
    ReaderSignals,
    EmbeddingSimilarity,
    NextInSeriesShelf,
    MoreByAuthorsShelf,
    SimilarToViewedShelf,
    PickedForYouShelf,
  ],
})
export class PersonalShelvesModule {}
