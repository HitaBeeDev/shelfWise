import { getCollections } from "@/lib/server-api/get-collections";

import { picksFrom } from "./picks-from";

export async function loadFeature() {
  const { items } = await getCollections();
  const club = items.find((c) => c.kind === "BOOK_CLUB");
  const picks = picksFrom(items, "BOOK_CLUB", 6);
  return club && picks.length > 0 ? { collection: club, picks } : null;
}
