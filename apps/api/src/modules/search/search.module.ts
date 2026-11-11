import { Module } from "@nestjs/common";

import { QueryVectorService } from "./query-vector.service.js";

/**
 * Smart search: query parsing (English and German), hybrid full-text + vector search with hard filters, suggestions, click logging for the search eval.
 *
 * Contract routes: search.*.
 */
@Module({ providers: [QueryVectorService], exports: [QueryVectorService] })
export class SearchModule {}
