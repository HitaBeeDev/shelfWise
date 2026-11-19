import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BookCard } from "@/components/shop/BookCard";
import { BookGridSkeleton } from "@/components/shop/BookGrid";
import { COLLECTION_KIND_LABEL } from "@/components/shop/collections/collection-labels";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { Skeleton } from "@/components/ui/Skeleton";
import { getCollection } from "@/lib/server-api";

const GRID = "grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";

export async function generateMetadata({
  params,
}: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const collection = await getCollection((await params).slug);
  if (!collection) return { title: "Collection not found" };
  return {
    title: collection.title,
    description: collection.description ?? `${collection.title}: books chosen by Shelfwise.`,
  };
}

async function CollectionView({ params }: Pick<PageProps<"/collections/[slug]">, "params">) {
  const collection = await getCollection((await params).slug);
  if (!collection) notFound();

  return (
    <>
      <header className="grid max-w-2xl gap-3">
        <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">
          {COLLECTION_KIND_LABEL[collection.kind]}
        </p>
        <h1 className="font-serif text-5xl tracking-tight">{collection.title}</h1>
        {collection.description && (
          <p className="text-lg text-pretty text-ink-muted">{collection.description}</p>
        )}
      </header>
      {collection.books.length > 0 ? (
        <ul className={GRID}>
          {collection.books.map(({ book, note }, i) => (
            <li key={book.id}>
              <BookCard book={book} priority={i < 4}>
                {note && <p className="text-xs text-ink-muted italic">“{note}”</p>}
              </BookCard>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="No books here right now"
          description="Every book on this shelf has left the shop. Have a look around the catalog."
        />
      )}
    </>
  );
}

/** ★ A curated collection's page (CHECKLIST 25.2): every book with staff's line on it. */
export default function CollectionPage({ params }: PageProps<"/collections/[slug]">) {
  return (
    <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-14 sm:px-6">
      <SectionErrorBoundary title="Couldn't load this collection">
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
