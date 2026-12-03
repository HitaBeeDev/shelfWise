-- The gift studio: each gift card keeps the design it was bought with (drawn in its email).
ALTER TABLE "gift_cards" ADD COLUMN "design" VARCHAR(20) NOT NULL DEFAULT 'classic';
ALTER TABLE "gift_cards" ADD CONSTRAINT "gift_cards_design_check"
  CHECK ("design" IN ('classic', 'bold', 'literary', 'curious'));
