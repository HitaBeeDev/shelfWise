"use client";

import type { ProductSummary } from "@shelfwise/shared";

import { Button } from "@/components/ui/Button";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";
import { useCartDrawer } from "@/stores/cartDrawerStore";

import { AddedCheck } from "./AddedCheck";
import { CartArrow } from "./CartArrow";
import { StagedLabel } from "./StagedLabel";
import { useQuickAdd } from "./use-quick-add";

const STAGES = ["add", "added", "view"] as const;
const LABEL_KEYS = ["book.addToCartLabel", "book.inCartLabel", "book.viewCartLabel"] as const;

/** Add → Added → View cart, the labels stacked in one cell so the button never resizes. */
export function StagedAddButton({
  book,
  className,
  spread,
}: {
  book: ProductSummary;
  className?: string;
  spread: boolean;
}) {
  const t = useT();
  const openCart = useCartDrawer((s) => s.setOpen);
  const { inCart, clicked, justAdded, add } = useQuickAdd(book);
  const stage = justAdded ? 1 : inCart ? 2 : 0;
  const labels = [
    [t("book.addToCart"), <CartArrow key="arrow" />],
    [<AddedCheck key="check" drawn={stage === 1} />, t("book.added")],
    [t("book.viewCart"), <CartArrow key="arrow" />],
  ];
  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={() => {
        if (stage === 1) return;
        if (stage === 2) return openCart(true);
        add();
      }}
      aria-haspopup={stage === 2 ? "dialog" : undefined}
      data-stage={STAGES[stage]}
      aria-label={t(LABEL_KEYS[stage], { title: book.title })}
      className={cn(
        "group/add grid overflow-hidden active:scale-[0.985] active:duration-(--motion-instant)",
        spread && "grid-cols-[minmax(0,1fr)] justify-stretch",
        spread && [
          "relative isolate",
          "before:absolute before:inset-0 before:-z-10 before:origin-left before:scale-x-0 before:bg-lime",
          "before:transition-transform before:duration-(--motion-fast) before:ease-page",
          "hover:before:scale-x-100 hover:before:duration-(--motion-standard)",
          "focus-visible:before:scale-x-100 data-[stage=added]:before:scale-x-100",
        ],
        className,
      )}
    >
      {labels.map((label, i) => (
        <StagedLabel key={i} index={i} stage={stage} spread={spread} animated={clicked}>
          {label}
        </StagedLabel>
      ))}
    </Button>
  );
}
