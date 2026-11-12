-- Checkout (CHECKLIST 14.1).

-- The shipping method the customer chose: part of the order (the contract's Order has it).
CREATE TYPE "shipping_method" AS ENUM ('STANDARD', 'EXPRESS');
ALTER TABLE "orders" ADD COLUMN "shipping_method" "shipping_method" NOT NULL DEFAULT 'STANDARD';

-- Human-friendly order numbers, SW-<year>-<6 digits> (CHECKLIST 14.4): one counter, never
-- reused, gaps allowed (a checkout whose payment couldn't start uses a number up). Demo
-- orders from the seed are numbered from 900001, out of this range.
CREATE SEQUENCE "order_number_seq" START 1 MAXVALUE 899999 NO CYCLE;
