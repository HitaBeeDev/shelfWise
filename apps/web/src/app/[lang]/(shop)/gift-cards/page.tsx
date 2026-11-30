import type { Metadata } from "next";
import { Suspense } from "react";

import { GiftCardBalance } from "@/components/shop/gift-cards/GiftCardBalance";
import { GiftCardShop } from "@/components/shop/gift-cards/GiftCardShop";
import { Skeleton } from "@/components/ui/Skeleton";
import { T } from "@/i18n/client";
import { getLang, getServerT, localeAlternates } from "@/i18n/server";
import { routes } from "@/lib/routes";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/gift-cards">): Promise<Metadata> {
  const t = await getServerT(params);
  return {
    title: t("giftPage.title"),
    description: t("giftPage.description"),
    alternates: localeAlternates(routes.giftCards(), await getLang(params)),
  };
}

/** ★ Gift cards (CHECKLIST 25.8): buy one, check a balance. */
export default function GiftCardsPage() {
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-12 px-4 py-12 sm:px-6">
      <header className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">
          <T k="giftPage.title" />
        </h1>
        <p className="max-w-2xl text-ink-muted">
          <T k="giftPage.lead" />
        </p>
      </header>
      {/* Reads today's date (the delivery day picker): rendered per visit, not prerendered. */}
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <GiftCardShop />
      </Suspense>
      <section aria-labelledby="balance-heading" className="grid gap-3 border-t border-line pt-8">
        <h2 id="balance-heading" className="font-serif text-2xl">
          <T k="giftPage.balance" />
        </h2>
        <GiftCardBalance />
      </section>
    </div>
  );
}
