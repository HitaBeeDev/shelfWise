import { supportTopicSchema } from "@shelfwise/shared";
import type { Metadata } from "next";
import { Suspense } from "react";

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

/** ★ Contact support (CHECKLIST 25.9 / 25.14). */
export default function SupportPage({ searchParams }: Props) {
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-8 px-4 py-12 sm:px-6">
      <header className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">
          <T k="contact.title" />
        </h1>
        <p className="text-ink-muted">
          <T k="contact.lead" />
        </p>
      </header>
      <SelfServiceTiles />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
