import { getCollections } from "@/lib/server-api/get-collections";

import { Pick } from "./home-data.types";
import { picksFrom } from "./picks-from";

export async function loadGallery(): Promise<Pick[]> {
  const { items } = await getCollections();
  return picksFrom(items, "STAFF_PICKS", 6);
}
