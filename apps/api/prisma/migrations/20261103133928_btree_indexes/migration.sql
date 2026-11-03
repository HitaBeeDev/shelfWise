-- CreateIndex
CREATE INDEX "orders_user_id_created_at_idx" ON "orders"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "orders_status_idx" ON "orders"("status");

-- CreateIndex
CREATE INDEX "product_authors_author_id_idx" ON "product_authors"("author_id");

-- CreateIndex
CREATE INDEX "products_genre_id_is_active_idx" ON "products"("genre_id", "is_active");

-- CreateIndex
CREATE INDEX "products_price_cents_idx" ON "products"("price_cents");

-- CreateIndex
CREATE INDEX "products_language_idx" ON "products"("language");

-- CreateIndex
CREATE INDEX "products_pages_idx" ON "products"("pages");

-- CreateIndex
CREATE INDEX "products_published_year_idx" ON "products"("published_year");

-- CreateIndex
CREATE INDEX "products_work_id_idx" ON "products"("work_id");
