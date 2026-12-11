import { formatCents } from "@/components/shop/PriceTag/format-cents";

/** Whole euros without ",00": "15 €", "12,50 €". */
export const euros = (cents: number) => formatCents(cents).replace(/,00(?=\s?€)/, "");
