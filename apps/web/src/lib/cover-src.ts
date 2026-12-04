const OPEN_LIBRARY_COVER = /^https:\/\/covers\.openlibrary\.org\/b\/id\/(\d+-[SML]\.jpg)$/;

/**
 * Where the browser loads a cover from: Open Library covers go through our own
 * `/api/covers` route (it gives up fast when Open Library is down); other images
 * (admin uploads) are unchanged.
 */
export function coverSrc(url: string): string;
export function coverSrc(url: string | null): string | null;
export function coverSrc(url: string | null): string | null {
  if (!url) return url;
  const match = OPEN_LIBRARY_COVER.exec(url);
  return match ? `/api/covers/${match[1]}` : url;
}
