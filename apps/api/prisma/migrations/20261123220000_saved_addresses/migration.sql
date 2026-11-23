-- Saved addresses (CHECKLIST 25.7).
-- CreateTable
CREATE TABLE "saved_addresses" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "label" VARCHAR(40),
    "full_name" VARCHAR(100) NOT NULL,
    "line1" VARCHAR(100) NOT NULL,
    "line2" VARCHAR(100),
    "postal_code" VARCHAR(12) NOT NULL,
    "city" VARCHAR(100) NOT NULL,
    "country" CHAR(2) NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "saved_addresses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "saved_addresses_user_id_created_at_idx" ON "saved_addresses"("user_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "saved_addresses" ADD CONSTRAINT "saved_addresses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Exactly one default per account while it has addresses (the app keeps "at least one").
CREATE UNIQUE INDEX "saved_addresses_one_default" ON "saved_addresses"("user_id") WHERE "is_default";
ALTER TABLE "saved_addresses" ADD CONSTRAINT "saved_addresses_country_check"
  CHECK ("country" IN ('DE', 'AT', 'CH'));
