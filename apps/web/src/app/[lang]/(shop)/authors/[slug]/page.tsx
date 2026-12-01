import type { AuthorSeries, ProductSummary } from "@shelfwise/shared";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AuthorJsonLd } from "@/components/seo/AuthorJsonLd";
import { AuthorPortrait } from "@/components/shop/author/AuthorPortrait";
import { FollowAuthorButton } from "@/components/shop/author/FollowAuthorButton";
import { ClampedText } from "@/components/shop/book/ClampedText";
import { BookGrid, BookGridSkeleton } from "@/components/shop/BookGrid";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { Skeleton } from "@/components/ui/Skeleton";
import { Link, T } from "@/i18n/client";
import { getLang, getServerT, publicPageMetadata } from "@/i18n/server";
import { groupAuthorBooks } from "@/lib/author-books";
import { routes } from "@/lib/routes";
import { getAuthor } from "@/lib/server-api";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/authors/[slug]">): Promise<Metadata> {
  const t = await getServerT(params);
  const { slug } = await params;
  const author = await getAuthor(slug);
  if (!author) return { title: t("authorPage.notFound") };
  return publicPageMetadata(routes.author(slug), await getLang(params), {
    title: author.name,
    description: author.bio ?? t("authorPage.description", { name: author.name }),
  });
}

async function Author({ params }: Pick<PageProps<"/[lang]/authors/[slug]">, "params">) {
  const author = await getAuthor((await params).slug);
  if (!author) notFound();
  const lang = await getLang(params);

  return (
    <>
      <AuthorJsonLd author={author} lang={lang} />
      <header className="flex max-w-3xl flex-col gap-6 sm:flex-row sm:items-start">
        {author.photo && <AuthorPortrait name={author.name} photo={author.photo} />}
        <div className="grid min-w-0 gap-3">
          <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">
            <T k="authorPage.eyebrow" />
          </p>
          <h1 className="font-serif text-5xl tracking-tight text-balance">{author.name}</h1>
          {/* Short at first (a few lines, "More" opens the rest): the books come next. */}
          {author.bio && (
            <ClampedText
              text={author.bio}
              className="max-w-prose text-lg text-pretty text-ink-muted"
            />
          )}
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
        <AuthorBooks books={author.books} series={author.series} />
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

/**
 * The books by series (each in reading order, linked to its series page), then the rest
 * newest first; one plain grid when none is in a series (§4.9).
 */
function AuthorBooks({ books, series }: { books: ProductSummary[]; series: AuthorSeries[] }) {
  const groups = groupAuthorBooks(books, series);
  if (groups.series.length === 0) return <BookGrid books={books} priorityCount={4} />;
  return (
    <div className="grid gap-12">
      {groups.series.map((s, i) => (
        <section key={s.slug} aria-labelledby={`series-${s.slug}`} className="grid gap-4">
          <h2 id={`series-${s.slug}`} className="font-serif text-2xl">
            <Link href={routes.series(s.slug)} className="hover:underline">
              {s.name}
            </Link>
          </h2>
          <BookGrid books={s.books} priorityCount={i === 0 ? 4 : 0} />
        </section>
      ))}
      {groups.other.length > 0 && (
        <section aria-labelledby="other-books" className="grid gap-4">
          <h2 id="other-books" className="font-serif text-2xl">
            <T k="authorPage.otherBooks" />
          </h2>
          <BookGrid books={groups.other} />
        </section>
      )}
    </div>
  );
}
