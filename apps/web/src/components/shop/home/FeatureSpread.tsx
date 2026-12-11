import { routes } from "@/lib/routes";

import { BookClub } from "./BookClub/BookClub";
import { loadFeature } from "./home-data/load-feature";

/** Server side of BookClub. */
export async function FeatureSpread() {
  const feature = await loadFeature();
  if (!feature) return null;
  const { collection, picks } = feature;
  return (
    <BookClub
      picks={picks}
      collectionHref={routes.collection(collection.slug)}
      collectionCount={collection.books.length}
    />
  );
}
