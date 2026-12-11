import type { OrderSummary, ProductSummary } from "@shelfwise/shared";

export type JournalEvent =
  | { kind: "saved"; at: string; id: string; book: ProductSummary }
  | { kind: "shelved"; at: string; id: string; title: string; slug: string | null }
  | { kind: "followed"; at: string; id: string; name: string; slug: string }
  | { kind: "ordered"; at: string; id: string; order: OrderSummary }
  | { kind: "giftCard"; at: string; id: string; last4: string };
