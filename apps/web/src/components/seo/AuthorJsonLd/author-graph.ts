import type { Author } from "@shelfwise/shared";

import type { Locale } from "@/i18n/config/config.types";
import { routes } from "@/lib/routes";

import { at } from "../shop-terms/at";

/** Open Library's author ids look like "OL3945898A"; anything else gets no link. */
export const OPEN_LIBRARY_AUTHOR = /^OL\d+A$/;

/**
 * The Open Library record goes in `sameAs` so search engines can tie the page to the right
 * person.
 */
export function authorGraph(author: Author, lang: Locale) {
  const url = at(routes.author(author.slug), lang);
  const key = author.openLibraryKey;
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url,
    mainEntity: {
      "@type": "Person",
      "@id": `${url}#person`,
      name: author.name,
      url,
      ...(author.bio ? { description: author.bio } : {}),
      ...(author.photo
        ? {
            image: {
              "@type": "ImageObject",
              contentUrl: author.photo.url,
              width: author.photo.width,
              height: author.photo.height,
              ...(author.photo.credit ? { creditText: author.photo.credit } : {}),
              copyrightNotice: author.photo.licence,
              ...(author.photo.licenceUrl ? { license: author.photo.licenceUrl } : {}),
              acquireLicensePage: author.photo.sourceUrl,
            },
          }
        : {}),
      ...(key && OPEN_LIBRARY_AUTHOR.test(key)
        ? { sameAs: [`https://openlibrary.org/authors/${key}`] }
        : {}),
    },
  };
}
