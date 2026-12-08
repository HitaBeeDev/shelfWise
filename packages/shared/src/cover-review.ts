/**
 * Open Library covers the shop doesn't show (docs/DATA_SOURCES.md "Cover review"). Its
 * images are member uploads, and some would mislead next to the shop's price or edition:
 * retailer stickers, another edition's artwork, heavy damage. Listed covers are hidden,
 * never edited; another cover of the edition or the typographic cover takes their place.
 */
export const FLAGGED_COVERS: Readonly<Record<number, string>> = {
  // The Daily Laws (Viking hardcover, ISBN 9780593299210, OL32904413M): a red "$1.00"
  // retailer sticker on the front; the edition has no other cover. Checked 2026-12-03.
  15288049: "retailer price sticker",
};

export function isFlaggedCover(coverId: number | null | undefined): boolean {
  return coverId != null && Object.hasOwn(FLAGGED_COVERS, coverId);
}
