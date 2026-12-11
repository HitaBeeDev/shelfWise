"use client";

import type { ProductSummary } from "@shelfwise/shared";

import { Button } from "@/components/ui/Button";
import { useT } from "@/i18n/client/use-t";

import { SimpleAddButton } from "./quick-add/SimpleAddButton";
import { StagedAddButton } from "./quick-add/StagedAddButton";

interface QuickAddButtonProps {
  book: ProductSummary;
  className?: string;
  withArrow?: boolean;
  spread?: boolean;
}

/**
 * A book already in the cart offers "Add another" instead of silently adding a second copy,
 * so a double click can't either.
 */
export function QuickAddButton({
  book,
  className,
  withArrow = false,
  spread = false,
}: QuickAddButtonProps) {
  const t = useT();
  if (book.stock === 0) {
    return (
      <Button variant="secondary" size="sm" disabled className={className}>
        {t("book.soldOut")}
      </Button>
    );
  }
  return withArrow ? (
    <StagedAddButton book={book} className={className} spread={spread} />
  ) : (
    <SimpleAddButton book={book} className={className} />
  );
}
