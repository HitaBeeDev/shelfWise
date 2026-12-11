import { Availability } from "./StockState.types";

/**
 * 0 stock is "Temporarily unavailable" unless staff marked the edition out of print, in
 * which case it won't come back.
 */
export function availability(stock: number, outOfPrint: boolean): Availability {
  if (stock === 0) return outOfPrint ? "OUT_OF_PRINT" : "TEMPORARILY_UNAVAILABLE";
  if (outOfPrint) return "LAST_COPIES";
  return stock <= 3 ? "LOW_STOCK" : "IN_STOCK";
}
