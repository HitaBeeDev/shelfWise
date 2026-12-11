import { CollectionLinks } from "./CollectionLinks";

export async function CollectionLinksSafe({ withCovers = false }: { withCovers?: boolean }) {
  try {
    return await CollectionLinks({ withCovers });
  } catch {
    return null;
  }
}
