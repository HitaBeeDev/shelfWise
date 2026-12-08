import { supportTopicSchema } from "@shelfwise/shared";
import type { Metadata } from "next";
import { Suspense } from "react";

import { PortfolioNote } from "@/components/shop/PortfolioNote";
import { ContactForm } from "@/components/shop/support/ContactForm";
import { SelfServiceTiles } from "@/components/shop/support/SelfServiceTiles";
import { Skeleton } from "@/components/ui/Skeleton";
import { T } from "@/i18n/client";
import { getLang, getServerT, publicPageMetadata } from "@/i18n/server";
import { routes } from "@/lib/routes";

type Props = PageProps<"/[lang]/support">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getServerT(params);
  return publicPageMetadata(routes.support(), await getLang(params), {
    title: t("contact.title"),
    description: t("contact.description"),
  });
}
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Form({ searchParams }: Pick<Props, "searchParams">) {
  const params = await searchParams;
  const topic = supportTopicSchema.safeParse(one(params.topic));
  return (
    <ContactForm
      orderNumber={one(params.order)?.slice(0, 20)}
      topic={topic.success ? topic.data : undefined}
    />
  );
}

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/** Barely there: the heading rises 6px (250ms), the rest fades in (220ms). */
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-sp-head] { animation: sp-rise 250ms ${EASE} backwards; }
  [data-sp-body] { animation: sp-fade 220ms ${EASE} 80ms backwards; }
}
@keyframes sp-rise { from { opacity: 0; translate: 0 6px; } }
@keyframes sp-fade { from { opacity: 0; } }
`;

/**
 * ★ Contact support (CHECKLIST 25.9 / 25.14): one of the quietest pages in the shop. A
 * small heading, three ways to sort it yourself as a plain index, then the form, in one
 * 800px column on the paper. No cards, no colour.
 */
export default function SupportPage({ searchParams }: Props) {
  return (
    <div className="mx-auto grid w-full max-w-[50rem] gap-7 px-6 pt-6 pb-16 sm:pt-8">
      <style href="support-page" precedence="default">
        {CSS}
      </style>
      <header data-sp-head="" className="grid gap-3">
        <p className="text-[0.6875rem] font-medium tracking-[0.16em] text-ink uppercase">
          Shelfwise <span className="text-ink-muted">/</span> <T k="contact.kicker" />
        </p>
        <h1 className="text-[clamp(2.25rem,1.6rem+1.6vw,3.25rem)] leading-[0.95] tracking-[-0.035em] text-ink">
          <span className="font-black uppercase">
            <T k="contact.hereTo" />
          </span>{" "}
          <em className="pr-[0.06em] font-editorial text-[1.1em] font-normal italic">
            <T k="contact.help" />
            <span className="text-vermilion">.</span>
          </em>
        </h1>
        <p className="text-[0.9375rem] text-ink-muted">
          <T k="contact.lead" />
        </p>
        <PortfolioNote k="contact.portfolio" quiet />
      </header>
      <div data-sp-body="" className="grid gap-8">
        <SelfServiceTiles />
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-none" />}>
          <Form searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
