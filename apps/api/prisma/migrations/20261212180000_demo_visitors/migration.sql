ALTER TABLE "users" ADD COLUMN "demo_expires_at" TIMESTAMPTZ(3);
ALTER TABLE "orders" ADD COLUMN "is_demo" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX "users_demo_expires_at_idx" ON "users"("demo_expires_at");
