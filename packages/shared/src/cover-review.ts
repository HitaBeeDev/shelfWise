/**
 * ★ Covers taken out of the shop after a look at them (docs/DATA_SOURCES.md "Cover
 * review"): Open Library's images are uploaded by its members, and a few are photos of a
 * second-hand copy rather than the publisher's artwork. A cover goes on this list when it
 * shows something that would mislead next to the shop's price or edition: a retailer's
 * price sticker, an unrelated promotional label, another edition's or language's artwork,
 * heavy damage or a hand over the book. Nothing is edited or erased in anyone's artwork:
 * a listed cover is simply not shown. Discovery picks another cover of the same edition
 * when Open Library has one; when it doesn't, the shop's own typographic cover (title and
 * author) stands in, and the edition's facts stay as they are.
 *
 * Keyed by Open Library cover id, with the reason and the date it was checked.
 */
export const FLAGGED_COVERS: Readonly<Record<number, string>> = {
  // The Daily Laws (Viking hardcover, ISBN 9780593299210, OL32904413M): a red "$1.00"
  // retailer sticker on the front; the edition has no other cover. Checked 2026-12-03.
  15288049: "retailer price sticker",
};

/** Whether a cover id is one the shop doesn't show (FLAGGED_COVERS). */
export function isFlaggedCover(coverId: number | null | undefined): boolean {
  return coverId != null && Object.hasOwn(FLAGGED_COVERS, coverId);
}
