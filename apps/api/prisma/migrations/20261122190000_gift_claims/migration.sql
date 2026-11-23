-- "Already bought" on shared wishlists, hidden from the owner (CHECKLIST 25.6).

-- CreateTable
CREATE TABLE "gift_claims" (
    "wishlist_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "buyer_name" TEXT,
    "claim_token_hash" CHAR(64) NOT NULL,
    "claimed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "gift_claims_pkey" PRIMARY KEY ("wishlist_id","product_id")
);

-- AddForeignKey
ALTER TABLE "gift_claims" ADD CONSTRAINT "gift_claims_wishlist_id_product_id_fkey" FOREIGN KEY ("wishlist_id", "product_id") REFERENCES "wishlist_items"("wishlist_id", "product_id") ON DELETE CASCADE ON UPDATE CASCADE;
