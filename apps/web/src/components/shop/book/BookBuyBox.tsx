import type { BookDetail, ProductSummary } from "@shelfwise/shared";

import { AlreadyOwned } from "@/components/bookshelf/BookShelfBox/AlreadyOwned";
import { BookShelfPicker } from "@/components/bookshelf/BookShelfBox/BookShelfPicker";
import { AddToCart } from "@/components/shop/book/AddToCart/AddToCart";
import { DeliveryEstimate } from "@/components/shop/book/DeliveryEstimate/DeliveryEstimate";
import { NotifyMe } from "@/components/shop/book/NotifyMe";
import { OtherFormats } from "@/components/shop/book/OtherFormats";
import { StockState } from "@/components/shop/book/StockState/StockState";
import { PriceTag } from "@/components/shop/PriceTag/PriceTag";
import { TaxNote } from "@/components/shop/PriceTag/TaxNote";
import { SaveToWishlist } from "@/components/shop/wishlist/SaveToWishlist/SaveToWishlist";
import { withdrawalNote } from "@/content/withdrawal/withdrawal-note";
import type { Locale } from "@/i18n/config/config.types";
import type { TFunction } from "@/i18n/messages/messages.types";

interface BookBuyBoxProps {
  book: BookDetail;
  summary: ProductSummary;
  t: TFunction;
  pageLang: Locale;
}

export function BookBuyBox({ book, summary, t, pageLang }: BookBuyBoxProps) {
  return (
    <div id="buy-box" className="grid gap-4 rounded-md border border-line bg-surface p-5 shadow-sm">
      {/* The first decision: which edition (format, language). Price and stock below
          are for the one chosen. */}
      <OtherFormats book={book} />
      {/* Price and stock on one line (a long stock label wraps on the right, the row
          never breaks), the tax note under them, then when it arrives: one block. */}
      <div className="grid gap-3">
        <div className="grid gap-1">
          <div className="flex items-baseline justify-between gap-4">
            <PriceTag cents={book.priceCents} size="lg" showTaxNote={false} />
            <StockState
              stock={book.stock}
              outOfPrint={book.outOfPrint}
              className="min-w-0 text-right"
            />
          </div>
          <TaxNote />
        </div>
        <DeliveryEstimate stock={book.stock} />
      </div>
      <AddToCart
        product={summary}
        unavailableLabel={t(
          book.outOfPrint ? "availability.OUT_OF_PRINT" : "availability.TEMPORARILY_UNAVAILABLE",
        )}
        actions={
          <>
            <SaveToWishlist
              book={summary}
              hasOtherFormats={book.otherEditions.some((e) => e.language === book.language)}
            />
            <BookShelfPicker productId={book.id} />
          </>
        }
      />
      {book.stock === 0 &&
        (book.outOfPrint ? (
          <p className="text-sm text-ink-muted">
            {t("bookPage.outOfPrint")}
            {book.otherEditions.some((e) => e.stock > 0) && t("bookPage.otherFormatMayBe")}
          </p>
        ) : (
          <NotifyMe slug={book.slug} title={book.title} />
        ))}
      {/* Small print, one row: "you already own this" (signed in, when it applies) and
          the withdrawal terms (when it can be bought). Empty rows collapse. */}
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-note text-ink-muted empty:hidden">
        <AlreadyOwned productId={book.id} />
        {book.stock > 0 && <span>{withdrawalNote(pageLang)}</span>}
      </div>
    </div>
  );
}
