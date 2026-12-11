/**
 * Card and validation errors carry Stripe's own shopper-facing message; anything else is
 * ours to word.
 */
export function paymentErrorMessage(error: { type?: string; message?: string }): string {
  if ((error.type === "card_error" || error.type === "validation_error") && error.message) {
    return error.message;
  }
  return "The payment couldn't be completed. Nothing was charged; please try again.";
}
