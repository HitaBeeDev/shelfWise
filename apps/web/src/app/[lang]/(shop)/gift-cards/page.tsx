import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import { Suspense } from "react";

import { GiftCardBalance } from "@/components/shop/gift-cards/GiftCardBalance";
import { GiftCardShop } from "@/components/shop/gift-cards/GiftCardShop";
import { Skeleton } from "@/components/ui/Skeleton";
import { T } from "@/i18n/client";
import { getLang, getServerT, publicPageMetadata } from "@/i18n/server";
import { routes } from "@/lib/routes";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/gift-cards">): Promise<Metadata> {
  const t = await getServerT(params);
  return publicPageMetadata(routes.giftCards(), await getLang(params), {
    title: t("giftPage.title"),
    description: t("giftPage.description"),
  });
}

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * The page's entrance, about 650ms with the phases overlapping, and only with motion
 * allowed: the headline's parts rise out of their masks 60ms apart (450ms), the line and
 * link beside it fade in, the form rises 8px as one group (250ms, from 120ms) and the
 * card and summary 12px (350ms, from 180ms). Everything is usable from the first frame.
 */
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-gc-line] { animation: gc-line 450ms ${EASE} backwards; animation-delay: calc(var(--k) * 60ms); }
  [data-gc-copy] { animation: gc-fade 220ms ${EASE} 200ms backwards; }
  [data-gc-form] > * { animation: gc-rise8 250ms ${EASE} 120ms backwards; }
  [data-gc-card] { animation: gc-rise12 350ms ${EASE} 180ms backwards; }
}
@keyframes gc-line { from { translate: 0 105%; } }
@keyframes gc-fade { from { opacity: 0; } }
@keyframes gc-rise8 { from { opacity: 0; translate: 0 8px; } }
@keyframes gc-rise12 { from { opacity: 0; translate: 0 12px; } }
`;

/** One masked part of a headline, risen into place on arrival. */
function Masked({ k, children }: { k: number; children: ReactNode }) {
  return (
    <span className="-mb-[0.14em] inline-block overflow-hidden pr-[0.1em] pb-[0.14em] align-bottom">
      <span data-gc-line="" style={{ "--k": k } as CSSProperties} className="inline-block">
        {children}
      </span>
    </span>
  );
}

/**
 * ★ Gift cards (CHECKLIST 25.8): buy one, check a balance. A compact editorial masthead
 * ("GIVE A good story.", one line on a wide screen), the purchase as a spread (form on the
 * left, the card and summary on the right) at the catalog's width, then a small section
 * for checking a card someone already has, with the terms beside it.
 */
export default function GiftCardsPage() {
  return (
    <div className="mx-auto grid w-full max-w-shell gap-7 px-6 pt-6 pb-16 md:px-12 xl:px-16">
      <style href="gift-cards-page" precedence="default">
        {CSS}
      </style>
      <header className="grid gap-x-12 gap-y-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-end">
        <div>
          <p className="text-[0.6875rem] font-medium tracking-[0.16em] text-ink uppercase">
            <T k="giftPage.kicker" />
          </p>
          <h1 className="mt-3 text-[clamp(2.5rem,1.4rem+3.2vw,4.25rem)] leading-[0.95] tracking-[-0.035em] text-ink">
            <Masked k={0}>
              <span className="font-black uppercase">
                <T k="giftPage.give" />
              </span>
            </Masked>{" "}
            <Masked k={1}>
              <em className="font-editorial text-[1.1em] font-normal tracking-[0.005em] italic">
                <T k="giftPage.story" />
                <span className="text-vermilion">.</span>
              </em>
            </Masked>
          </h1>
        </div>
        <div data-gc-copy="" className="grid gap-2 lg:justify-items-end lg:text-right">
          <p className="text-[0.9375rem] leading-relaxed text-ink-muted">
            <T k="giftPage.tagline" />
          </p>
          <a
            href="#balance"
            className="text-[0.8125rem] font-medium text-ink underline decoration-ink/25 underline-offset-4 transition-[text-decoration-color] duration-[160ms] hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            <T k="giftPage.checkBalance" /> ↓
          </a>
        </div>
      </header>
      {/* Reads today's date (the delivery day picker): rendered per visit, not prerendered. */}
      <Suspense fallback={<Skeleton className="h-[32rem] w-full rounded-none" />}>
        <GiftCardShop />
      </Suspense>
      <section
        id="balance"
        aria-labelledby="balance-heading"
        className="mt-6 grid scroll-mt-24 gap-x-12 gap-y-6 border-t border-ink pt-6 lg:grid-cols-[minmax(0,58fr)_minmax(0,42fr)]"
      >
        <div className="grid content-start gap-5">
          <h2
            id="balance-heading"
            className="text-[clamp(1.75rem,1.2rem+1.4vw,2.5rem)] leading-[0.95] tracking-[-0.03em] text-ink"
          >
            <span className="font-black uppercase">
              <T k="giftPage.haveA" />
            </span>{" "}
            <em className="font-editorial text-[1.1em] font-normal italic">
              <T k="giftPage.haveB" />
              <span className="text-vermilion">?</span>
            </em>
          </h2>
          <GiftCardBalance />
        </div>
        <p className="max-w-[46ch] text-sm leading-relaxed text-ink-muted lg:pt-1">
          <T k="giftPage.lead" />
        </p>
      </section>
    </div>
  );
}
