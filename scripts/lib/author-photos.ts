// Author portraits from Wikidata + Wikimedia Commons (CHECKLIST 25.5). Pure: the queries,
// and the answers → one licensed photo per Open Library author key.
//
// Wikidata links a person to their Open Library author record (P648) and to a picture
// on Commons (P18). Wikidata itself is CC0, but each Commons file has its own licence,
// so the file's licence, author and page come from the Commons API (extmetadata), and a
// photo is kept only when its licence allows reuse with attribution: CC0, public domain,
// CC BY, CC BY-SA. Non-commercial, no-derivatives, GFDL-only and unknown are left out.

import { type AuthorPhoto, type BookSeed, WIKIMEDIA_IMAGE_HOSTS } from "@shelfwise/shared";

/** One SPARQL result row (application/sparql-results+json). */
export interface PhotoRow {
  ol: { value: string };
  /** `http://commons.wikimedia.org/wiki/Special:FilePath/Haruki%20Murakami.jpg` */
  image: { value: string };
}

/** Authors per SPARQL query: the VALUES list stays well under Wikidata's limits. */
export const AUTHORS_PER_QUERY = 150;
/** Titles per Commons API request (its limit for normal clients). */
export const FILES_PER_REQUEST = 50;
/** Thumbnail width asked of Commons: sharp at 160 CSS px on a 2× screen, small to send. */
export const THUMB_WIDTH = 400;

export function authorPhotosQuery(authorKeys: string[]): string {
  for (const key of authorKeys) {
    if (!/^OL\d+A$/.test(key)) throw new Error(`Not an Open Library author key: ${key}`);
  }
  return `SELECT ?ol ?image WHERE {
  VALUES ?ol { ${authorKeys.map((k) => `"${k}"`).join(" ")} }
  ?person wdt:P648 ?ol ; wdt:P18 ?image .
}`;
}

/** The Commons file name ("Haruki Murakami.jpg") from a P18 value, or null. */
export function commonsFileName(image: string): string | null {
  const match = /\/Special:FilePath\/(.+)$/.exec(image);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]!).replace(/_/g, " ").trim() || null;
  } catch {
    return null;
  }
}

/** How Commons titles a file: "File:" + the name, underscores as spaces, first letter up. */
export function fileTitle(name: string): string {
  const spaced = name.replace(/_/g, " ").trim();
  return `File:${spaced.charAt(0).toUpperCase()}${spaced.slice(1)}`;
}

export function commonsInfoUrl(fileNames: string[]): string {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    prop: "imageinfo",
    iiprop: "url|size|extmetadata",
    iiurlwidth: String(THUMB_WIDTH),
    iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl|AttributionRequired",
    titles: fileNames.map(fileTitle).join("|"),
  });
  return `https://commons.wikimedia.org/w/api.php?${params.toString()}`;
}

/** One page of a Commons `prop=imageinfo` answer (formatversion=2). */
export interface CommonsPage {
  title: string;
  missing?: boolean;
  imageinfo?: {
    thumburl?: string;
    thumbwidth?: number;
    thumbheight?: number;
    descriptionurl?: string;
    extmetadata?: Record<string, { value?: unknown } | undefined>;
  }[];
}

const meta = (page: CommonsPage, key: string): string => {
  const value = page.imageinfo?.[0]?.extmetadata?.[key]?.value;
  return typeof value === "string" ? value : "";
};

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

/** Commons' Artist field is HTML ("<a href=…>Jane Doe</a>"): plain text, one line. */
export function plainText(html: string): string {
  return (
    html
      .replace(/<[^>]*>/g, " ")
      .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (whole, code: string) => {
        if (code.startsWith("#x")) return String.fromCodePoint(parseInt(code.slice(2), 16));
        if (code.startsWith("#")) return String.fromCodePoint(Number(code.slice(1)));
        return ENTITIES[code.toLowerCase()] ?? whole;
      })
      // Footnote markers copied from Wikipedia: "Phillip Leonian [ 1 ]".
      .replace(/\s*\[\s*\d+\s*\]/g, "")
      .replace(/\s+/g, " ")
      .trim()
  );
}

/** At most `max` characters, cut at a word with "…". */
function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max / 2)).trimEnd()}…`;
}

/**
 * The licence as shown, or null when the file can't be reused here. CC licences with
 * NC or ND, GFDL-only, "fair use" and anything unrecognised are null.
 */
export function reusableLicence(shortName: string): string | null {
  const name = shortName.replace(/\s+/g, " ").trim();
  if (/^CC0\b/i.test(name)) return "CC0";
  if (/^(public domain|PD\b|PD-)/i.test(name)) return "Public domain";
  const cc = /^CC BY(-SA)? (\d\.\d)( [a-z]{2,3})?$/i.exec(name);
  if (cc) return `CC BY${cc[1] ? "-SA" : ""} ${cc[2]}${cc[3] ? cc[3].toLowerCase() : ""}`;
  return null;
}

/** A Commons page → the photo to store, or null when it isn't usable. */
export function photoFromCommons(page: CommonsPage): AuthorPhoto | null {
  const info = page.imageinfo?.[0];
  if (page.missing || !info?.thumburl || !info.thumbwidth || !info.thumbheight) return null;
  if (!info.descriptionurl) return null;
  const licence = reusableLicence(meta(page, "LicenseShortName"));
  if (!licence) return null;
  let url: URL;
  try {
    url = new URL(info.thumburl);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || !WIKIMEDIA_IMAGE_HOSTS.includes(url.hostname)) return null;
  // Commons adds tracking parameters (utm_source…) to thumbnail links; not needed.
  url.search = "";
  const credit = clip(plainText(meta(page, "Artist")), 200) || null;
  // CC BY and CC BY-SA need the author's name next to the photo.
  if (licence.startsWith("CC BY") && !credit) return null;
  const licenceUrl = meta(page, "LicenseUrl")
    .trim()
    .replace(/^http:/, "https:");
  return {
    url: url.toString(),
    width: info.thumbwidth,
    height: info.thumbheight,
    credit,
    licence,
    licenceUrl: /^https:\/\/\S+$/.test(licenceUrl) ? licenceUrl : null,
    sourceUrl: info.descriptionurl.replace(/^http:/, "https:"),
  };
}

/**
 * Rows + Commons pages → one photo per author key. An author with several pictures gets
 * the first usable one by file name (stable across runs).
 */
export function photosByAuthor(rows: PhotoRow[], pages: CommonsPage[]): Map<string, AuthorPhoto> {
  const byTitle = new Map(pages.map((page) => [page.title, page]));
  const files = new Map<string, string[]>();
  for (const row of rows) {
    const name = commonsFileName(row.image.value);
    if (!name) continue;
    const list = files.get(row.ol.value) ?? [];
    if (!list.includes(name)) list.push(name);
    files.set(row.ol.value, list);
  }
  const photos = new Map<string, AuthorPhoto>();
  for (const [key, names] of files) {
    for (const name of [...names].sort()) {
      const page = byTitle.get(fileTitle(name));
      const photo = page ? photoFromCommons(page) : null;
      if (photo) {
        photos.set(key, photo);
        break;
      }
    }
  }
  return photos;
}

/** Every author credit gets its photo (or null), wherever the author appears. */
export function withAuthorPhotos(books: BookSeed[], photos: Map<string, AuthorPhoto>): BookSeed[] {
  return books.map((book) => ({
    ...book,
    authors: book.authors.map((author) => ({
      ...author,
      photo: (author.openLibraryKey && photos.get(author.openLibraryKey)) || null,
    })),
  }));
}

/** The Open Library author keys credited as AUTHOR in a normalized catalog, sorted. */
export function catalogAuthorKeys(books: Pick<BookSeed, "authors">[]): string[] {
  const keys = new Set<string>();
  for (const book of books) {
    for (const author of book.authors) {
      if (author.role === "AUTHOR" && author.openLibraryKey) keys.add(author.openLibraryKey);
    }
  }
  return [...keys].sort();
}
