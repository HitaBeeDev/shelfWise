import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AuthorPortrait } from "@/components/shop/author/AuthorPortrait";
import { FollowAuthorButton } from "@/components/shop/author/FollowAuthorButton";
import { BookGrid, BookGridSkeleton } from "@/components/shop/BookGrid";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { Skeleton } from "@/components/ui/Skeleton";
import { getAuthor } from "@/lib/server-api";

export async function generateMetadata({
  params,
}: PageProps<"/authors/[slug]">): Promise<Metadata> {
  const author = await getAuthor((await params).slug);
  if (!author) return { title: "Author not found" };
  return {
    title: author.name,
    description: author.bio ?? `Books by ${author.name} in English and German.`,
  };
}

async function Author({ params }: Pick<PageProps<"/authors/[slug]">, "params">) {
  const author = await getAuthor((await params).slug);
  if (!author) notFound();

  return (
    <>
      <header className="flex max-w-3xl flex-col gap-6 sm:flex-row sm:items-start">
        {author.photo && <AuthorPortrait name={author.name} photo={author.photo} />}
        <div className="grid min-w-0 gap-3">
          <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">Author</p>
          <h1 className="font-serif text-5xl tracking-tight text-balance">{author.name}</h1>
          {author.bio && <p className="text-lg text-pretty text-ink-muted">{author.bio}</p>}
          <p className="text-sm text-ink-muted">
            {author.books.length} {author.books.length === 1 ? "book" : "books"} in the shop
          </p>
          <FollowAuthorButton slug={author.slug} name={author.name} />
        </div>
      </header>
      {author.books.length > 0 ? (
        <BookGrid books={author.books} priorityCount={4} />
      ) : (
        <EmptyState
          title="No books in stock right now"
          description={`We don't have any books by ${author.name} at the moment.`}
        />
      )}
    </>
  );
}

function AuthorSkeleton() {
  return (
    <>
      <div aria-hidden className="grid max-w-2xl gap-3">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-12 w-80" />
        <Skeleton className="h-5 w-full" />
      </div>
      <BookGridSkeleton count={5} />
    </>
  );
}

export default function AuthorPage({ params }: PageProps<"/authors/[slug]">) {
  return (
    <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6">
      <SectionErrorBoundary title="Couldn't load this author">
        <Suspense fallback={<AuthorSkeleton />}>
          <Author params={params} />
        </Suspense>
      </SectionErrorBoundary>
    </div>
  );
}
