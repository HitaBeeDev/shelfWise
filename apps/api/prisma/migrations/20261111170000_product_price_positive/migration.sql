-- Buchpreisbindung (DECISIONS D6): a book always sells at its fixed list price, so a
-- price of 0 (a free giveaway) is as much a discount as any other. Was ">= 0".
ALTER TABLE "products" DROP CONSTRAINT "products_price_cents_check";
ALTER TABLE "products" ADD CONSTRAINT "products_price_cents_check" CHECK ("price_cents" > 0);
