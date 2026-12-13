import { AFTER_SALES_MESSAGES } from "./after-sales-messages";
import { API_MESSAGES } from "./api-messages";
import { DEMO_MESSAGES } from "./demo-messages";
import { FORM_FALLBACK_MESSAGES } from "./form-fallback-messages";
import { PAYMENT_MESSAGES } from "./payment-messages";
import { SHELF_IMPORT_MESSAGES } from "./shelf-import-messages";
import { VALIDATION_MESSAGES } from "./validation-messages";

/**
 * API errors and shared validation messages stay English at the source, so logs and the
 * admin read alike, and are translated here at display.
 */
export const EXACT_MESSAGES: Record<string, string> = {
  ...VALIDATION_MESSAGES,
  ...DEMO_MESSAGES,
  ...PAYMENT_MESSAGES,
  ...AFTER_SALES_MESSAGES,
  ...SHELF_IMPORT_MESSAGES,
  ...FORM_FALLBACK_MESSAGES,
  ...API_MESSAGES,
};
