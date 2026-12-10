import { Injectable, Logger } from "@nestjs/common";

import { PrismaService } from "../../../prisma/prisma.service.js";
import { EmbeddingsQueue } from "../../../queues/embeddings.queue.js";
import { RedisService } from "../../../redis/redis.service.js";
import { LiveCatalogService } from "../live-catalog.service.js";
import { textLanguage } from "../normalize/edition-text.js";
import { OpenLibraryProvider } from "../open-library.provider.js";
import { isOpenLibraryOutage } from "../open-library-errors.js";
import { enrichmentSelect, missingEditions } from "./enrichment.js";

const ENRICHED_TTL_SECONDS = 30 * 24 * 3_600;

/**
 * Adds the description and other editions the first time a page opens. Never fatal: a
 * slow Open Library leaves the page as it is.
 */
@Injectable()
export class LiveBookEnricher {
  private readonly log = new Logger("LiveCatalog");

  constructor(
    private readonly prisma: PrismaService,
    private readonly provider: OpenLibraryProvider,
    private readonly catalog: LiveCatalogService,
    private readonly embeddings: EmbeddingsQueue,
    private readonly redis: RedisService,
  ) {}

  get enabled(): boolean {
    return this.catalog.enabled;
  }

  /** True when the page changed, so its cache must go. */
  async enrich(productId: string): Promise<boolean> {
    if (!this.enabled) return false;
    const flag = `openlibrary:v1:enriched:${productId}`;
    if (this.redis.isReady && (await this.redis.exists(flag).catch(() => 0))) return false;
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: enrichmentSelect,
    });
    const workKey = product?.work.openLibraryKey;
    if (!product || !workKey) return false;

    let changed = false;
    try {
      if (!product.description.trim()) {
        const description = await this.provider.workDescription(workKey);
        // Work descriptions are mostly English; a German edition waits for a German one.
        if (description && textLanguage(description) === product.language) {
          await this.prisma.product.update({
            where: { id: product.id },
            data: { description },
            select: { id: true },
          });
          await this.embeddings.enqueueIfChanged([product.id]);
          changed = true;
        }
      }
      const editions = await this.provider.editions({
        workKey,
        workTitle: product.work.title,
        authors: product.authors.map((a) => ({
          name: a.author.name,
          key: a.author.openLibraryKey,
        })),
        firstPublishedYear: product.work.firstPublishedYear,
        tags: product.tags,
        genre: product.genre.slug,
      });
      const wanted = missingEditions(editions, product.work.editions);
      if (wanted.length > 0) {
        const saved = await this.catalog.save(wanted);
        changed ||= saved.some(Boolean);
      }
    } catch (error) {
      if (isOpenLibraryOutage(error)) {
        this.log.warn(`Book page enrichment skipped: ${error.message}`);
        return changed; // not flagged, so a later visit tries again
      }
      throw error;
    }
    if (this.redis.isReady) {
      await this.redis.set(flag, "1", "EX", ENRICHED_TTL_SECONDS).catch(() => undefined);
    }
    return changed;
  }
}
