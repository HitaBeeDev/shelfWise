import { Module } from "@nestjs/common";

import { ProductsController } from "./products.controller.js";
import { ProductsService } from "./products.service.js";

/**
 * The catalog of editions (a product is one edition, one ISBN; the UI says "book"): listing with filters, the book page, "other formats" of the same work, similar books. Keeps Product.authorNames in step with its ProductAuthor rows (author-names.ts).
 *
 * Contract routes: books.* (except reviews).
 */
@Module({ controllers: [ProductsController], providers: [ProductsService] })
export class ProductsModule {}
