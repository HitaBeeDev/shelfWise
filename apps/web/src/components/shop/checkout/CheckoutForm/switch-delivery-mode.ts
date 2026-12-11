import type { CheckoutFormApi, DeliveryMode } from "./CheckoutForm.types";

export function switchDeliveryMode(form: CheckoutFormApi, mode: DeliveryMode, next: DeliveryMode) {
  if (next === mode) return;
  const line1 = form.getValues("shippingAddress.line1");
  const fromPoint = /^(Packstation|Postfiliale) \d{3}$/.test(line1);
  if (next === "HOME") {
    form.setValue("deliveryPoint", null);
    if (fromPoint) form.setValue("shippingAddress.line1", "");
  } else {
    form.setValue("deliveryPoint", { type: next, number: "" });
    form.setValue("shippingAddress.line1", "");
    form.setValue("shippingAddress.line2", "");
    form.setValue("shippingAddress.country", "DE");
    form.setValue("deliveryNote", "");
    // Express doesn't go to lockers.
    if (form.getValues("shippingMethod") === "EXPRESS") form.setValue("shippingMethod", "STANDARD");
  }
  form.clearErrors(["shippingAddress", "deliveryPoint", "deliveryNote"]);
}
