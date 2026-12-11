import { notFound } from "next/navigation";

import { AuthorJsonLd } from "@/components/seo/AuthorJsonLd/AuthorJsonLd";
import { AuthorBooks } from "@/components/shop/author/AuthorBooks";
import { AuthorHeader } from "@/components/shop/author/AuthorHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { T } from "@/i18n/client/T";
import { getLang } from "@/i18n/server/get-lang";
import { getAuthor } from "@/lib/server-api/get-author";

type Params = PageProps<"/[lang]/authors/[slug]">["params"];

export async function AuthorFromParams({ params }: { params: Params }) {
  const author = await getAuthor((await params).slug);
  if (!author) notFound();
  const lang = await getLang(params);

  return (
    <>
      <AuthorJsonLd author={author} lang={lang} />
      <AuthorHeader author={author} bookCount={author.books.length} />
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
