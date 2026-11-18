-- CHECKLIST 25.1: gift options per cart line, copied to the order line. Wrapping is free
-- (no money column); the card message is optional, only on a gift, and at most 300
-- characters (GIFT_MESSAGE_MAX_LENGTH in @shelfwise/shared).
ALTER TABLE "cart_items" ADD COLUMN "is_gift" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "gift_message" TEXT;
ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_gift_message_check"
  CHECK ("gift_message" IS NULL OR ("is_gift" AND char_length("gift_message") BETWEEN 1 AND 300));

ALTER TABLE "order_items" ADD COLUMN "is_gift" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "gift_message" TEXT;
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_gift_message_check"
  CHECK ("gift_message" IS NULL OR ("is_gift" AND char_length("gift_message") BETWEEN 1 AND 300));
