import type {
  CartItem,
  CheckoutInput,
  checkoutInputSchema,
  DeliveryPointType,
  OrderTotals,
  PaymentProvider,
  ShippingMethod,
} from "@shelfwise/shared";
import type { ReactNode } from "react";
import type { UseFormReturn } from "react-hook-form";
import type { z } from "zod";

export type Values = CheckoutInput;

export type DeliveryMode = "HOME" | DeliveryPointType;

export type CheckoutFormApi = UseFormReturn<z.input<typeof checkoutInputSchema>, unknown, Values>;

export interface CheckoutFormProps {
  subtotalCents: number;
  items: CartItem[];
  totals: OrderTotals;
  promoCode?: string;
  onMethodChange: (method: ShippingMethod) => void;
  /**
   * If it throws (a book sold out meanwhile), the API error is shown on the form.
   */
  onComplete: (values: Values) => Promise<void>;
  /** An earlier step is being edited: any order created from the old details is void. */
  onEditDetails: () => void;
  payment: ReactNode;
  paymentProvider?: PaymentProvider;
}
