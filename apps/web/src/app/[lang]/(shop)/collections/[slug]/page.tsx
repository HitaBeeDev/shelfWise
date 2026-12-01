import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ItemListJsonLd } from "@/components/seo/ItemListJsonLd";
import { BookCard } from "@/components/shop/BookCard";
import { BookGridSkeleton } from "@/components/shop/BookGrid";
import { EmptyState } from "@/components/ui/EmptyState";
import { Reveal } from "@/components/ui/Reveal";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { Skeleton } from "@/components/ui/Skeleton";
import { T } from "@/i18n/client";
import { getLang, getServerT, publicPageMetadata } from "@/i18n/server";
import { bookGrid } from "@/lib/book-grid";
import { routes } from "@/lib/routes";
import { getCollection } from "@/lib/server-api";

const GRID = bookGrid();

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/collections/[slug]">): Promise<Metadata> {
  const t = await getServerT(params);
  const { slug } = await params;
  const collection = await getCollection(slug);
  if (!collection) return { title: t("collection.notFound") };
  return publicPageMetadata(routes.collection(slug), await getLang(params), {
    title: collection.title,
    description: collection.description ?? t("collection.description", { title: collection.title }),
  });
}

async function CollectionView({ params }: Pick<PageProps<"/[lang]/collections/[slug]">, "params">) {
  const collection = await getCollection((await params).slug);
  if (!collection) notFound();
  const lang = await getLang(params);

  return (
    <>
      {collection.books.length > 0 && (
        <ItemListJsonLd
          name={collection.title}
          path={routes.collection(collection.slug)}
          lang={lang}
          books={collection.books.map((b) => b.book)}
        />
      )}
      <header className="grid max-w-2xl gap-3">
        <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">
          <T k={`collection.kind.${collection.kind}`} />
        </p>
        <h1 className="font-serif text-5xl tracking-tight">{collection.title}</h1>
        {collection.description && (
          <p className="text-lg text-pretty text-ink-muted">{collection.description}</p>
        )}
      </header>
      {collection.books.length > 0 ? (
        <Reveal>
          <ul className={GRID}>
            {collection.books.map(({ book, note }, i) => (
              <li key={book.id}>
                <BookCard book={book} priority={i < 4}>
                  {note && <p className="text-xs text-ink-muted italic">“{note}”</p>}
                </BookCard>
              </li>
            ))}
          </ul>
        </Reveal>
      ) : (
        <EmptyState
          title={<T k="collection.empty" />}
          description={<T k="collection.emptyHint" />}
        />
      )}
    </>
  );
}

/** ★ A curated collection's page (CHECKLIST 25.2): every book with staff's line on it. */
export default function CollectionPage({ params }: PageProps<"/[lang]/collections/[slug]">) {
  return (
    <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-14 sm:px-6">
      <SectionErrorBoundary title={<T k="collection.error" />}>
        <Suspense
          fallback={
            <>
              <div aria-hidden className="grid max-w-2xl gap-3">
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-12 w-80" />
                <Skeleton className="h-5 w-full" />
              </div>
              <BookGridSkeleton count={5} />
            </>
          }
        >
          <CollectionView params={params} />
        </Suspense>
      </SectionErrorBoundary>
    </div>
  );
}
