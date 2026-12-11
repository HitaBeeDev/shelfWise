import { T } from "@/i18n/client/T";

/** The visible heading is decorative; screen readers still hear "Checkout". */
export function CheckoutMasthead() {
  return (
    <header className="grid gap-1.5 pt-6 pb-6 md:pt-8 md:pb-8">
      <p className="text-[0.6875rem] font-semibold tracking-[0.16em] text-ink-muted uppercase">
        <T k="checkoutPage.kicker" />
        <span aria-hidden className="px-1.5 font-normal">
          /
        </span>
        <T k="checkoutPage.chapter" />
      </p>
      <h1 className="text-[clamp(2.25rem,1.7rem+1.6vw,3.25rem)] leading-[0.95] tracking-[-0.04em] text-ink">
        <span className="sr-only">
          <T k="checkoutPage.title" />:{" "}
        </span>
        <span className="font-black uppercase">
          <T k="checkoutPage.almost" />
        </span>{" "}
        <em className="pr-[0.06em] font-editorial text-[1.1em] font-normal italic">
          <T k="checkoutPage.yours" />
          <span className="text-vermilion">.</span>
        </em>
      </h1>
    </header>
  );
}
