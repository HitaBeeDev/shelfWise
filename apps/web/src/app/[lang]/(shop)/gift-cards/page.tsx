import type { Metadata } from "next";
import { Suspense } from "react";

import { GiftStudio } from "@/components/shop/gift-cards/GiftStudio";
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

/**
 * ★ Gift cards (CHECKLIST 25.8) as the gift studio: the whole width given to designing
 * the card, the balance check a dialog from the studio's top line, and the terms in one
 * quiet line underneath.
 */
export default function GiftCardsPage() {
  return (
    <>
      {/* Reads today's date (the delivery day): rendered per visit, not prerendered. */}
      <Suspense fallback={<div className="min-h-[calc(100dvh-6.25rem)] bg-[#909dec]" />}>
        <GiftStudio />
      </Suspense>
      <div className="mx-auto grid w-full max-w-shell gap-x-10 gap-y-2 px-6 pt-6 pb-14 text-sm text-ink-muted md:grid-cols-[12rem_minmax(0,1fr)] md:px-12 xl:px-16">
        <p className="text-[0.6875rem] font-medium tracking-[0.16em] text-ink uppercase">
          <T k="giftStudio.terms" />
        </p>
        <p className="max-w-[72ch] leading-relaxed">
          <T k="giftPage.lead" />
        </p>
      </div>
    </>
  );
}
