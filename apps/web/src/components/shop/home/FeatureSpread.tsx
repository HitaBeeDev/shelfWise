import { routes } from "@/lib/routes";

import { BookClub } from "./BookClub";
import { loadFeature } from "./home-data";

/**
 * ★ N° 03, the book club, as a full-width magazine spread (see BookClub). Server side:
 * the club's collection and its picks (in stock, with a cover and the reading group's
 * own line), at most six.
 */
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
