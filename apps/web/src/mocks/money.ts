/**
 * Money rules live in @shelfwise/shared (one rule for the API, the mock and the checkout
 * UI). Re-exported here so mock code keeps one import site.
 */
export { orderTotals, shippingCentsFor as shippingCents, vatFromGross } from "@shelfwise/shared";
