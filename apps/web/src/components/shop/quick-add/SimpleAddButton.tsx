"use client";

import type { ProductSummary } from "@shelfwise/shared";

import { Button } from "@/components/ui/Button";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { AddedCheck } from "./AddedCheck";
import { useQuickAdd } from "./use-quick-add";

export function SimpleAddButton({ book, className }: { book: ProductSummary; className?: string }) {
  const t = useT();
  const { inCart, clicked, justAdded, add } = useQuickAdd(book);
  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={() => {
        if (!justAdded) add();
      }}
      aria-label={t(inCart ? "book.inCartLabel" : "book.addToCartLabel", { title: book.title })}
      className={className}
    >
      <span
        key={justAdded ? "added" : inCart ? "in" : "add"}
        className={cn(
          "inline-flex items-center gap-1",
          clicked &&
            "transition-[opacity,scale] duration-300 ease-emphasis motion-reduce:transition-none starting:scale-75 starting:opacity-0",
        )}
      >
        {justAdded ? (
          <>
            <AddedCheck drawn />
            {t("book.added")}
          </>
        ) : inCart ? (
          t("book.inCart")
        ) : (
          t("book.addToCart")
        )}
      </span>
    </Button>
  );
}
