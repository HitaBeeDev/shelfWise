import type { ProductSummary } from "@shelfwise/shared";

import { BookCover } from "@/components/shop/BookCover/BookCover";
import { Link } from "@/i18n/client/Link";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

interface LineCoverProps {
  product: ProductSummary;
  soldOut: boolean;
  sizes: string;
  className?: string;
}

export function LineCover({ product, soldOut, sizes, className }: LineCoverProps) {
  return (
    <Link href={routes.book(product.slug)} tabIndex={-1} aria-hidden className={className}>
      <BookCover
        title={product.title}
        authorNames={product.authorNames}
        coverId={product.coverId}
        imageUrl={product.coverUrl}
        genreSlug={product.genre.slug}
        sizes={sizes}
        coverSize="M"
        className={cn(soldOut && "opacity-50 grayscale")}
      />
    </Link>
  );
}
