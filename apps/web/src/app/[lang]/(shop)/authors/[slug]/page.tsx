import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AuthorPortrait } from "@/components/shop/author/AuthorPortrait";
import { FollowAuthorButton } from "@/components/shop/author/FollowAuthorButton";
import { BookGrid, BookGridSkeleton } from "@/components/shop/BookGrid";
import { EmptyState } from "@/components/ui/EmptyState";
import { Reveal } from "@/components/ui/Reveal";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { Skeleton } from "@/components/ui/Skeleton";
import { T } from "@/i18n/client";
import { getLang, getServerT, localeAlternates } from "@/i18n/server";
import { routes } from "@/lib/routes";
import { getAuthor } from "@/lib/server-api";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/authors/[slug]">): Promise<Metadata> {
  const t = await getServerT(params);
  const { slug } = await params;
  const author = await getAuthor(slug);
  if (!author) return { title: t("authorPage.notFound") };
  return {
    title: author.name,
    description: author.bio ?? t("authorPage.description", { name: author.name }),
    alternates: localeAlternates(routes.author(slug), await getLang(params)),
  };
}

async function Author({ params }: Pick<PageProps<"/[lang]/authors/[slug]">, "params">) {
  const author = await getAuthor((await params).slug);
  if (!author) notFound();

  return (
    <>
      <header className="flex max-w-3xl flex-col gap-6 sm:flex-row sm:items-start">
        {author.photo && <AuthorPortrait name={author.name} photo={author.photo} />}
        <div className="grid min-w-0 gap-3">
          <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">
            <T k="authorPage.eyebrow" />
          </p>
          <h1 className="font-serif text-5xl tracking-tight text-balance">{author.name}</h1>
          {author.bio && <p className="text-lg text-pretty text-ink-muted">{author.bio}</p>}
          <p className="text-sm text-ink-muted">
            <T
              k={author.books.length === 1 ? "authorPage.count.one" : "authorPage.count.other"}
              vars={{ count: author.books.length }}
            />
          </p>
          <FollowAuthorButton slug={author.slug} name={author.name} />
        </div>
      </header>
      {author.books.length > 0 ? (
        <Reveal>
          <BookGrid books={author.books} priorityCount={4} />
        </Reveal>
      ) : (
        <EmptyState
          title={<T k="authorPage.empty" />}
          description={<T k="authorPage.emptyHint" vars={{ name: author.name }} />}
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

export default function AuthorPage({ params }: PageProps<"/[lang]/authors/[slug]">) {
  return (
    <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6">
      <SectionErrorBoundary title={<T k="authorPage.error" />}>
        <Suspense fallback={<AuthorSkeleton />}>
          <Author params={params} />
        </Suspense>
      </SectionErrorBoundary>
    </div>
  );
}
