import { notFound } from "next/navigation";

import { ItemListJsonLd } from "@/components/seo/ItemListJsonLd/ItemListJsonLd";
import { CollectionBooks } from "@/components/shop/collections/CollectionBooks";
import { CollectionHeader } from "@/components/shop/collections/CollectionHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { T } from "@/i18n/client/T";
import { getLang } from "@/i18n/server/get-lang";
import { routes } from "@/lib/routes";
import { getCollection } from "@/lib/server-api/get-collection";

type Params = PageProps<"/[lang]/collections/[slug]">["params"];

export async function CollectionFromParams({ params }: { params: Params }) {
  const collection = await getCollection((await params).slug);
  if (!collection) notFound();
  const lang = await getLang(params);
  const hasBooks = collection.books.length > 0;

  return (
    <>
      {hasBooks && (
        <ItemListJsonLd
          name={collection.title}
          path={routes.collection(collection.slug)}
          lang={lang}
          books={collection.books.map((b) => b.book)}
        />
      )}
      <CollectionHeader collection={collection} />
      {hasBooks ? (
        <CollectionBooks books={collection.books} />
      ) : (
        <EmptyState
          title={<T k="collection.empty" />}
          description={<T k="collection.emptyHint" />}
        />
      )}
    </>
  );
}
