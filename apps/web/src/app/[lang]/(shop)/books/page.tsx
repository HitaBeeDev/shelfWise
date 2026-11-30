import type { Metadata } from "next";
import { Suspense } from "react";

import { CatalogSkeleton } from "@/components/shop/catalog/CatalogSkeleton";
import { CatalogView } from "@/components/shop/catalog/CatalogView";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { T } from "@/i18n/client";
import { getLang, getServerT, localeAlternates } from "@/i18n/server";
import { routes } from "@/lib/routes";

export async function generateMetadata({ params }: PageProps<"/[lang]/books">): Promise<Metadata> {
  const t = await getServerT(params);
  return {
    title: t("catalog.meta.title"),
    description: t("catalog.meta.description"),
    alternates: localeAlternates(routes.books(), await getLang(params)),
  };
}

async function Catalog({ params, searchParams }: PageProps<"/[lang]/books">) {
  const [lang, query] = await Promise.all([getLang(params), searchParams]);
  return <CatalogView lang={lang} searchParams={query} />;
}

export default function BooksPage({ params, searchParams }: PageProps<"/[lang]/books">) {
  return (
    <SectionErrorBoundary title={<T k="catalog.error" />} className="mx-auto my-16 w-full max-w-xl">
      <Suspense fallback={<CatalogSkeleton />}>
        <Catalog params={params} searchParams={searchParams} />
      </Suspense>
    </SectionErrorBoundary>
  );
}
