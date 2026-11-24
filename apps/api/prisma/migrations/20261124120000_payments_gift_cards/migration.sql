-- Payments, invoices & gift cards (CHECKLIST 25.8, portfolio demo).
-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "gift_card_cents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "payment_label" VARCHAR(60),
ADD COLUMN     "payment_method" VARCHAR(20),
ADD COLUMN     "promo_code" VARCHAR(32),
ADD COLUMN     "shipping_discount_cents" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "saved_payment_methods" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "type" VARCHAR(20) NOT NULL,
    "brand" VARCHAR(30),
    "last4" CHAR(4) NOT NULL,
    "exp_month" SMALLINT,
    "exp_year" SMALLINT,
    "holder" VARCHAR(100) NOT NULL,
    "provider_ref" TEXT NOT NULL,
    "fingerprint" CHAR(64) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_payment_methods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gift_cards" (
    "id" UUID NOT NULL,
    "code_hash" CHAR(64) NOT NULL,
    "last4" CHAR(4) NOT NULL,
    "initial_cents" INTEGER NOT NULL,
    "balance_cents" INTEGER NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'EUR',
    "purchaser_user_id" UUID,
    "purchaser_email" TEXT NOT NULL,
    "recipient_name" VARCHAR(100) NOT NULL,
    "recipient_email" TEXT NOT NULL,
    "sender_name" VARCHAR(100) NOT NULL,
    "message" VARCHAR(300),
    "deliver_on" DATE NOT NULL,
    "delivered_at" TIMESTAMPTZ(3),
    "expires_on" DATE NOT NULL,
    "payment_label" VARCHAR(60) NOT NULL,
    "wallet_user_id" UUID,
    "added_to_wallet_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "gift_cards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gift_card_transactions" (
    "id" UUID NOT NULL,
    "gift_card_id" UUID NOT NULL,
    "order_id" UUID,
    "kind" VARCHAR(10) NOT NULL,
    "amount_cents" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "gift_card_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "saved_payment_methods_provider_ref_key" ON "saved_payment_methods"("provider_ref");

-- CreateIndex
CREATE INDEX "saved_payment_methods_user_id_created_at_idx" ON "saved_payment_methods"("user_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "saved_payment_methods_user_id_fingerprint_key" ON "saved_payment_methods"("user_id", "fingerprint");

-- CreateIndex
CREATE UNIQUE INDEX "gift_cards_code_hash_key" ON "gift_cards"("code_hash");

-- CreateIndex
CREATE INDEX "gift_cards_wallet_user_id_idx" ON "gift_cards"("wallet_user_id");

-- CreateIndex
CREATE INDEX "gift_card_transactions_gift_card_id_idx" ON "gift_card_transactions"("gift_card_id");

-- CreateIndex
CREATE INDEX "gift_card_transactions_order_id_idx" ON "gift_card_transactions"("order_id");

-- AddForeignKey
ALTER TABLE "saved_payment_methods" ADD CONSTRAINT "saved_payment_methods_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gift_cards" ADD CONSTRAINT "gift_cards_wallet_user_id_fkey" FOREIGN KEY ("wallet_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gift_card_transactions" ADD CONSTRAINT "gift_card_transactions_gift_card_id_fkey" FOREIGN KEY ("gift_card_id") REFERENCES "gift_cards"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gift_card_transactions" ADD CONSTRAINT "gift_card_transactions_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- A promo code reaches the shipping only (Buchpreisbindung); gift cards pay at most the total.
ALTER TABLE "orders" ADD CONSTRAINT "orders_shipping_discount_check"
  CHECK ("shipping_discount_cents" BETWEEN 0 AND "shipping_cents");
ALTER TABLE "orders" ADD CONSTRAINT "orders_gift_card_cents_check"
  CHECK ("gift_card_cents" BETWEEN 0 AND "total_cents");
ALTER TABLE "saved_payment_methods" ADD CONSTRAINT "saved_payment_methods_type_check"
  CHECK ("type" IN ('card', 'sepa_debit'));
ALTER TABLE "gift_cards" ADD CONSTRAINT "gift_cards_balance_check"
  CHECK ("balance_cents" >= 0 AND "balance_cents" <= "initial_cents");
ALTER TABLE "gift_cards" ADD CONSTRAINT "gift_cards_initial_check"
  CHECK ("initial_cents" BETWEEN 500 AND 25000);
ALTER TABLE "gift_card_transactions" ADD CONSTRAINT "gift_card_transactions_kind_check"
  CHECK (("kind" = 'ISSUE' AND "amount_cents" > 0)
      OR ("kind" = 'REDEEM' AND "amount_cents" < 0)
      OR ("kind" = 'RELEASE' AND "amount_cents" > 0));
