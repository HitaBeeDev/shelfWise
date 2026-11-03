/**
 * Demo reviews (CHECKLIST 8.2): ~30 hand-written templates, never Faker text (Faker writes
 * nonsense). Each template only talks about things true of its whole genre group (a
 * twist for crime, worldbuilding for fantasy, clear explanations for science), so no
 * review claims something about a book it can't know. German editions get German ones.
 *
 * Reviewers are mostly demo customers who received the book in a demo order, so
 * `verifiedPurchase` is real; a few reviews come from customers who didn't buy it here.
 * Pure and deterministic (Faker with a fixed seed); seed.ts writes the result.
 */
import { fakerDE as faker } from "@faker-js/faker";
import type { BookSeed, Language } from "@shelfwise/shared";

import type { DemoOrder } from "./demo-data.ts";

type Group = "page-turner" | "speculative" | "romance" | "literary" | "nonfiction" | "any";

const GROUP_OF: Record<string, Group> = {
  mystery: "page-turner",
  thriller: "page-turner",
  fantasy: "speculative",
  "science-fiction": "speculative",
  romance: "romance",
  literary: "literary",
  historical: "literary",
  classics: "literary",
  history: "nonfiction",
  science: "nonfiction",
  biography: "nonfiction",
};

interface Template {
  group: Group;
  language: Language;
  rating: 1 | 2 | 3 | 4 | 5;
  body: string;
}

export const REVIEW_TEMPLATES: readonly Template[] = [
  // ── English ──────────────────────────────────────────────────────────────
  {
    group: "page-turner",
    language: "en",
    rating: 5,
    body: "Read it in two evenings. The pacing never lets up, and I did not see the ending coming.",
  },
  {
    group: "page-turner",
    language: "en",
    rating: 4,
    body: "Tense and well plotted. The middle drags for a few chapters, but the last third more than makes up for it.",
  },
  {
    group: "page-turner",
    language: "en",
    rating: 3,
    body: "Gripping set-up, but I guessed the culprit about halfway through, which took some of the fun out of it.",
  },
  {
    group: "page-turner",
    language: "en",
    rating: 2,
    body: "Too many twists for their own sake. By the end I had stopped caring who did it.",
  },
  {
    group: "speculative",
    language: "en",
    rating: 5,
    body: "The worldbuilding is fantastic: it feels lived-in without pages of exposition. Already ordered the next one.",
  },
  {
    group: "speculative",
    language: "en",
    rating: 4,
    body: "Big ideas and a world I'd happily go back to. Some of the side characters could have used more room.",
  },
  {
    group: "speculative",
    language: "en",
    rating: 3,
    body: "Imaginative, but the first hundred pages are slow while everything is set up. It gets better after that.",
  },
  {
    group: "romance",
    language: "en",
    rating: 5,
    body: "The chemistry between the two leads is just right, and the banter made me laugh out loud more than once.",
  },
  {
    group: "romance",
    language: "en",
    rating: 4,
    body: "Warm, funny and a little predictable, which was exactly what I wanted this week.",
  },
  {
    group: "romance",
    language: "en",
    rating: 3,
    body: "Sweet enough, but the misunderstanding in the middle could have been cleared up with one honest conversation.",
  },
  {
    group: "literary",
    language: "en",
    rating: 5,
    body: "Beautifully written. I kept stopping to reread sentences, and the characters stayed with me for days.",
  },
  {
    group: "literary",
    language: "en",
    rating: 4,
    body: "A slow, rewarding read. Not much happens on the surface, but the characters are drawn with real care.",
  },
  {
    group: "literary",
    language: "en",
    rating: 3,
    body: "I admired it more than I enjoyed it. The prose is lovely; the ending felt abrupt.",
  },
  {
    group: "nonfiction",
    language: "en",
    rating: 5,
    body: "Clear, well researched and never dry. I learned something on almost every page.",
  },
  {
    group: "nonfiction",
    language: "en",
    rating: 4,
    body: "Very readable for a book this full of facts. A few chapters repeat themselves, but it's worth it.",
  },
  {
    group: "nonfiction",
    language: "en",
    rating: 3,
    body: "Interesting subject, but it could have been a hundred pages shorter.",
  },
  {
    group: "any",
    language: "en",
    rating: 5,
    body: "Bought it as a gift, ended up reading it first. No regrets.",
  },
  {
    group: "any",
    language: "en",
    rating: 4,
    body: "Solid read. Arrived quickly and well packed, too.",
  },
  {
    group: "any",
    language: "en",
    rating: 2,
    body: "Not for me, I'm afraid. I can see why others love it, but I struggled to finish.",
  },
  // ── Deutsch ──────────────────────────────────────────────────────────────
  {
    group: "page-turner",
    language: "de",
    rating: 5,
    body: "Spannend bis zur letzten Seite. Mit dem Ende hatte ich überhaupt nicht gerechnet.",
  },
  {
    group: "page-turner",
    language: "de",
    rating: 4,
    body: "Ein solider Krimi mit guter Atmosphäre. In der Mitte etwas langatmig, das Finale entschädigt aber.",
  },
  {
    group: "page-turner",
    language: "de",
    rating: 3,
    body: "Gute Idee, aber den Täter habe ich zu früh erraten.",
  },
  {
    group: "speculative",
    language: "de",
    rating: 5,
    body: "Eine Welt, in die man sofort eintaucht. Ich habe das Buch kaum aus der Hand gelegt.",
  },
  {
    group: "speculative",
    language: "de",
    rating: 4,
    body: "Fantasievoll und klug erzählt. Der Anfang braucht ein bisschen, dann wird es richtig gut.",
  },
  {
    group: "romance",
    language: "de",
    rating: 4,
    body: "Herzerwärmend und mit viel Humor. Genau das Richtige für ein verregnetes Wochenende.",
  },
  {
    group: "romance",
    language: "de",
    rating: 3,
    body: "Nett zu lesen, aber ziemlich vorhersehbar.",
  },
  {
    group: "literary",
    language: "de",
    rating: 5,
    body: "Sprachlich wunderschön. Die Figuren sind mir richtig ans Herz gewachsen.",
  },
  {
    group: "literary",
    language: "de",
    rating: 4,
    body: "Ein ruhiges, nachdenkliches Buch, das lange nachwirkt.",
  },
  {
    group: "nonfiction",
    language: "de",
    rating: 5,
    body: "Verständlich geschrieben und gut recherchiert. Sehr empfehlenswert.",
  },
  {
    group: "nonfiction",
    language: "de",
    rating: 3,
    body: "Interessantes Thema, stellenweise aber etwas trocken.",
  },
  {
    group: "any",
    language: "de",
    rating: 4,
    body: "Schnell geliefert, gut verpackt und ein schönes Buch. Gerne wieder.",
  },
  {
    group: "any",
    language: "de",
    rating: 2,
    body: "Leider nicht mein Fall, ich habe nach der Hälfte aufgehört.",
  },
];

export interface DemoReview {
  isbn: string;
  /** Index into the demo customers list. */
  customer: number;
  rating: number;
  body: string;
  verifiedPurchase: boolean;
  createdAt: Date;
}

/** Statuses after which the customer has (or had) the book: verified purchase. */
const RECEIVED = new Set(["PAID", "FULFILLED", "SHIPPED", "DELIVERED"]);
/** Share of received order lines that get reviewed, and extra unverified reviews. */
const REVIEW_CHANCE = 0.45;
const UNVERIFIED_REVIEWS = 40;
const DAY = 86_400_000;

function pickTemplate(book: BookSeed): Template {
  const group = GROUP_OF[book.genre] ?? "any";
  const fitting = REVIEW_TEMPLATES.filter(
    (t) => t.language === book.language && (t.group === group || t.group === "any"),
  );
  // Real reviews lean positive.
  return faker.helpers.weightedArrayElement(
    fitting.map((t) => ({ value: t, weight: { 5: 5, 4: 5, 3: 3, 2: 1, 1: 1 }[t.rating] })),
  );
}

export function buildReviews(
  books: readonly BookSeed[],
  orders: readonly DemoOrder[],
  customerCount: number,
  today: Date,
): DemoReview[] {
  faker.seed(20_261_104);
  const byIsbn = new Map(books.map((book) => [book.isbn, book]));
  // Who received what: decides verifiedPurchase for every review, however it came about.
  const received = new Set(
    orders.flatMap((order) =>
      order.customer !== null && RECEIVED.has(order.status)
        ? order.items.map((item) => `${order.customer}|${item.isbn}`)
        : [],
    ),
  );
  const reviews = new Map<string, DemoReview>();
  const add = (review: DemoReview) => {
    const key = `${review.customer}|${review.isbn}`; // one per user per product
    if (!reviews.has(key)) reviews.set(key, { ...review, verifiedPurchase: received.has(key) });
  };

  // Buyers reviewing what they received, a few days to weeks after ordering.
  for (const order of orders) {
    if (order.customer === null || !RECEIVED.has(order.status)) continue;
    for (const item of order.items) {
      const book = byIsbn.get(item.isbn);
      if (!book || faker.number.float({ min: 0, max: 1 }) > REVIEW_CHANCE) continue;
      const template = pickTemplate(book);
      add({
        isbn: book.isbn,
        customer: order.customer,
        rating: template.rating,
        body: template.body,
        verifiedPurchase: true,
        createdAt: new Date(
          order.createdAt.getTime() + faker.number.int({ min: 4, max: 30 }) * DAY,
        ),
      });
    }
  }

  // Some customers review books they didn't buy here.
  // Start of the day, like the orders: the same day always gives the same dates.
  const now = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  for (let i = 0; i < UNVERIFIED_REVIEWS; i++) {
    const book = faker.helpers.arrayElement(books);
    const template = pickTemplate(book);
    add({
      isbn: book.isbn,
      customer: faker.number.int({ min: 0, max: customerCount - 1 }),
      rating: template.rating,
      body: template.body,
      verifiedPurchase: false,
      createdAt: new Date(now - faker.number.int({ min: 1, max: 200 }) * DAY),
    });
  }

  // A buyer's review of a very recent order would land in the future: those wait.
  return [...reviews.values()]
    .filter((review) => review.createdAt.getTime() <= now)
    .sort((a, b) => a.isbn.localeCompare(b.isbn) || a.customer - b.customer);
}
