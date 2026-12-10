import { isBoxSet, type Language, notTheBookReason, toTags } from "@shelfwise/shared";

import { editionCover, editionIsbn, editionLanguage } from "./normalize/edition-checks.js";
import { descriptionOf, editionAuthors, matchingDescription } from "./normalize/edition-text.js";
import {
  type EditionDetails,
  isRejection,
  type Normalized,
  reject,
  type SearchDoc,
  str,
} from "./normalize/open-library-records.js";
import { editionFormat, editionPages, editionYears } from "./normalize/print-edition-checks.js";
import { genreOf } from "./search-query/subjects.js";

/*
 * Same quality rules as the seed, applied to results as shown, never by fetching extra
 * pages to replace what they drop. The edition's own record wins over the work's (the
 * German Fourth Wing has 768 pages; the work's median says 522). Nothing missing is
 * guessed: an edition without a stated format isn't shown.
 */

/**
 * `genre` is used when the subjects name none of ours; `thisYear` excludes future-dated
 * records.
 */
export function normalizeResult(
  doc: SearchDoc,
  details: EditionDetails | undefined,
  options: { language?: Language; genre?: string | null; thisYear: number },
): Normalized {
  const edition = doc.editions?.docs?.[0];
  const workKey = doc.key?.replace("/works/", "");
  if (!edition || !workKey) return reject("no edition");
  const editionKey = edition.key?.replace("/books/", "") ?? "";
  if (!details) return reject("edition record unavailable");

  const isbn = editionIsbn(edition, details);
  if (!isbn) return reject("no ISBN-13");
  const language = editionLanguage(edition, details, options.language);
  if (isRejection(language)) return language;
  const coverId = editionCover(edition, details);
  if (isRejection(coverId)) return coverId;
  const format = editionFormat(edition, details);
  if (isRejection(format)) return format;
  const pages = editionPages(details);
  if (isRejection(pages)) return pages;
  const years = editionYears(doc, edition, details, options.thisYear);
  if (isRejection(years)) return years;

  const publisher =
    (Array.isArray(details.publishers) ? str(details.publishers[0]) : null) ??
    str(edition.publisher?.[0]);
  if (!publisher) return reject("no publisher");

  const title = str(details.title) ?? str(edition.title);
  const workTitle = str(doc.title) ?? title;
  if (!title || !workTitle) return reject("no title");
  const subtitle = str(details.subtitle) ?? str(edition.subtitle);
  const notTheBook = notTheBookReason({ title, subtitle, fullTitle: workTitle, publisher });
  if (notTheBook) return reject(notTheBook);
  if (isBoxSet(title) || isBoxSet(workTitle)) return reject("box set");

  const authors = editionAuthors(doc, details);
  if (authors.length === 0) return reject("no author");

  const subjects = doc.subject ?? [];
  const tags = toTags(subjects);
  return {
    ok: true,
    book: {
      workKey,
      editionKey,
      isbn,
      title,
      subtitle,
      workTitle,
      authors,
      language,
      format,
      pages,
      ...years,
      publisher: publisher.slice(0, 200),
      coverId,
      description: matchingDescription(descriptionOf(details.description), language),
      tags,
      // "Fiction, thrillers, suspense" is one raw subject but yields the tag "thrillers".
      genre: genreOf([...subjects, ...tags], options.genre ?? null),
      readers: doc.readinglog_count ?? 0,
    },
  };
}
