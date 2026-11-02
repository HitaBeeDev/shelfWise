"use client";

import { Button } from "@/components/ui/Button";
import { useAddToCart } from "@/lib/queries/cart";

interface QuickAddButtonProps {
  productId: string;
  title: string;
  inStock: boolean;
  className?: string;
}

/** One-click add to cart from a book card. */
export function QuickAddButton({ productId, title, inStock, className }: QuickAddButtonProps) {
  const addToCart = useAddToCart();

  if (!inStock) {
    return (
      <Button variant="secondary" size="sm" disabled className={className}>
        Sold out
      </Button>
    );
  }

  return (
    <Button
      variant="secondary"
      size="sm"
      loading={addToCart.isPending}
      onClick={() => addToCart.mutate({ productId, title })}
      aria-label={`Add ${title} to cart`}
      className={className}
    >
      Add to cart
    </Button>
  );
}
