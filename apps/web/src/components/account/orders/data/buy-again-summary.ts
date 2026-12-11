interface BuyAgainResult {
  added: ReadonlyArray<{ quantity: number; title: string }>;
  skipped: ReadonlyArray<{ title: string; reason: string }>;
}

export function buyAgainSummary(
  { added, skipped }: BuyAgainResult,
  localize: (message: string) => string,
) {
  const addedLine = added.map((item) => `${item.quantity} × ${item.title}`).join(", ");
  const skippedLine = skipped.map((item) => `${item.title}: ${localize(item.reason)}`).join(" ");

  return [addedLine, skippedLine].filter(Boolean).join(" · ");
}
