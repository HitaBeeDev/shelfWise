import type { DemoConfirmResponse, DemoPaymentInput, PaymentMethod } from "@shelfwise/shared";

export type Choice = PaymentMethod | `saved:${string}`;

export type Answer = Pick<DemoConfirmResponse, "status" | "message">;

export interface DemoPaymentProps {
  /** After gift cards; 0 means gift cards pay it all. */
  amountCents: number;
  email: string;
  holderName: string;
  confirm: (payment: DemoPaymentInput) => Promise<Answer>;
  onSucceeded: () => void;
  payVerb?: "pay" | "buy";
}
