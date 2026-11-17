import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  cleanDescription,
  looksCutOff,
  looksForeign,
  looksLikeSpam,
  MAX_LENGTH,
  resolveDescription,
} from "./descriptions.ts";

const long = (start: string) =>
  `${start} ${"The story follows her across three summers. ".repeat(3)}`.trim();

describe("cleanDescription", () => {
  it("turns markdown links into text and drops reference definitions", () => {
    const raw =
      "A tale by [Ursula K. Le Guin](https://openlibrary.org/a/OL1A) and [more][1].\r\n\r\n[1]: https://example.org/x";
    assert.equal(cleanDescription(raw), "A tale by Ursula K. Le Guin and more.");
  });

  it("drops ([source][1]) credits", () => {
    assert.equal(
      cleanDescription("A quiet novel. ([source][1])\n\n[1]: https://x.org"),
      "A quiet novel.",
    );
  });

  it("cuts everything from a ---------- separator", () => {
    assert.equal(
      cleanDescription("The real text.\n\n----------\nContains:\n- Book one"),
      "The real text.",
    );
  });

  it("drops a repeated translation that would push it past MAX_LENGTH", () => {
    const english = `As his plane lands, Toru remembers Tokyo. ${"x".repeat(900)}`;
    const spanish = `Mientras su avión aterriza, Toru recuerda Tokio. ${"y".repeat(900)}`;
    assert.equal(cleanDescription(`${english}\r\n\r\n${spanish}`), english);
  });

  it("always keeps the first paragraph, even a long one", () => {
    const one = "z".repeat(MAX_LENGTH + 100);
    assert.equal(cleanDescription(`${one}\n\nsecond`), one);
  });

  it("normalizes spaces and blank lines", () => {
    assert.equal(
      cleanDescription("  One  two\t three.\n\n\n\nNext   one.  "),
      "One two three.\n\nNext one.",
    );
  });
});

describe("cleanDescription on real Open Library shapes", () => {
  it("strips HTML and entities", () => {
    assert.equal(
      cleanDescription("<p><i>The Great Gatsby</i> is a novel &amp; more.</p><p>Second.</p>"),
      "The Great Gatsby is a novel & more.\n\nSecond.",
    );
  });

  it("strips markdown bold and italic", () => {
    assert.equal(
      cleanDescription("**Ambition will fuel him.** A *dark* tale."),
      "Ambition will fuel him. A dark tale.",
    );
  });

  it("drops Source: credit lines and --back cover", () => {
    assert.equal(
      cleanDescription("Ein Roman über Wanderarbeiter.\n\nSource: https://www.klett-sprachen.de/x"),
      "Ein Roman über Wanderarbeiter.",
    );
    assert.equal(
      cleanDescription("He runs for his life...\n--back cover"),
      "He runs for his life...",
    );
  });

  it("drops escaped star ratings", () => {
    assert.equal(
      cleanDescription("Ab 10 Jahren, \\*\\*\\*\\*\\*, Yvonne V."),
      "Ab 10 Jahren, , Yvonne V.",
    );
  });
});

describe("cleanDescription credits and links (real works)", () => {
  it("drops trailing credits", () => {
    assert.equal(
      cleanDescription("Nietzsche's place in philosophy ...\"--Description from www.amazon.com"),
      "Nietzsche's place in philosophy ...\"",
    );
    assert.equal(
      cleanDescription("Ranked third.\n\n(From https://en.wikipedia.org/wiki/Lord_of_the_Flies)"),
      "Ranked third.",
    );
    assert.equal(
      cleanDescription("A novel of the sea. (Source: Wikipedia)"),
      "A novel of the sea.",
    );
  });

  it("drops *** scene breaks but keeps editors' [brackets] in quotes", () => {
    assert.equal(
      cleanDescription("His fantasy.\n\n***\n\nRegal and strong."),
      "His fantasy.\n\nRegal and strong.",
    );
    assert.equal(cleanDescription("of [his] life become worthy"), "of [his] life become worthy");
  });

  it("drops short link-only paragraphs and Contains: lists", () => {
    assert.equal(
      cleanDescription("Ultimately healed her.\n\nwww.cherylstrayed.com"),
      "Ultimately healed her.",
    );
    assert.equal(
      cleanDescription(
        "The campaign of President Herney.\n\nContains:\n[Deception Point [1/2]](https://openlibrary.org/works/OL1W)",
      ),
      "The campaign of President Herney.",
    );
    assert.equal(
      cleanDescription(
        "Hows and whens.\n\nThe ebook can be found elsewhere on the web at:\nhttp://x.org/b",
      ),
      "Hows and whens.",
    );
  });
});

describe("looksLikeSpam", () => {
  it("flags links, phone numbers and betting ads", () => {
    assert.equal(looksLikeSpam("reach them at 1-800-259-17.05 (US) for nonstop access"), true);
    assert.equal(looksLikeSpam("book flights +1-855-505-4855 (US)"), true);
    assert.equal(looksLikeSpam("78Win là một nhà cái cá cược trực tuyến"), true);
    assert.equal(looksLikeSpam("Visit https://spam.example now"), true);
  });

  it("leaves real blurbs alone", () => {
    assert.equal(looksLikeSpam("He's betting his life that he can beat the game."), false);
    assert.equal(looksLikeSpam("Trevor Noah kam 1984 im Township Soweto zur Welt."), false);
  });
});

describe("resolveDescription", () => {
  it("prefers the edition's own description (it is in the edition's language)", () => {
    const result = resolveDescription({
      edition: long("Die junge Celaena"),
      work: long("Celaena owes"),
    });
    assert.deepEqual(result, {
      description: long("Die junge Celaena"),
      descriptionSource: "OPEN_LIBRARY",
    });
  });

  it("falls back to the work description, including the { type, value } shape", () => {
    const result = resolveDescription({
      edition: "Roman",
      work: { type: "/type/text", value: long("A student") },
    });
    assert.deepEqual(result, { description: long("A student"), descriptionSource: "OPEN_LIBRARY" });
  });

  it("uses a Shelfwise description only when it was checked", () => {
    const draft = { description: long("A detective in Kyoto"), checked: false };
    assert.deepEqual(resolveDescription({ shelfwise: draft }), { rejected: "no description" });
    assert.deepEqual(resolveDescription({ shelfwise: { ...draft, checked: true } }), {
      description: long("A detective in Kyoto"),
      descriptionSource: "SHELFWISE",
    });
  });

  it("skips a spam edition description and uses the work's", () => {
    const result = resolveDescription({
      edition: long("Yes, Expedia operates 24/7 at 1-800-259-1705 (US) and"),
      work: long("A student"),
    });
    assert.deepEqual(result, { description: long("A student"), descriptionSource: "OPEN_LIBRARY" });
  });

  it("skips a description copied from Wikipedia (CC BY-SA)", () => {
    const result = resolveDescription({
      edition: long(
        "We is set in the future. (Source: [Wikipedia](https://en.wikipedia.org/wiki/We))",
      ),
      work: long("A student"),
    });
    assert.deepEqual(result, { description: long("A student"), descriptionSource: "OPEN_LIBRARY" });
  });

  it("rejects labels too short to describe anything", () => {
    assert.deepEqual(resolveDescription({ edition: "A novel.", work: "Fiction" }), {
      rejected: "no description",
    });
  });
});

describe("cut-off and foreign-language descriptions", () => {
  const cutOff =
    "Is a dystopian novel completed in 1921. It was written in response to the author's personal experiences.";
  const spanish =
    "Cien años de soledad es una novela del escritor colombiano Gabriel García Márquez, que narra la historia de la familia Buendía.";
  const french =
    "D'où venons-nous ? Que sommes-nous ? Pourquoi sommes-nous là ? Jusqu'à présent, seules la religion et la philosophie y répondaient.";
  const german =
    "Was macht das eigene Leben lebenswert? Was tun, wenn die Lebensleiter keine weiteren Stufen mehr bietet? Ein Arzt erzählt.";

  it("spots a text that lost its subject, not a question or a shouted tagline", () => {
    assert.equal(looksCutOff(cutOff), true);
    assert.equal(looksCutOff("Was macht das eigene Leben lebenswert?"), false); // German "what"
    assert.equal(looksCutOff("HAS THE DEVASTATING DUKE FINALLY FOUND A BRIDE?"), false);
    assert.equal(looksCutOff("Is it love? A summer in Rome changes everything."), false);
  });

  it("spots French and Spanish, not English or German (even with a foreign title)", () => {
    assert.equal(looksForeign(spanish), true);
    assert.equal(looksForeign(french), true);
    assert.equal(looksForeign(german), false);
    assert.equal(
      looksForeign(
        "Suite française is the novel Irène Némirovsky wrote during the war it tells of.",
      ),
      false,
    );
  });

  it("prefers the next source, then an approved Shelfwise text, and keeps a flawed one as the last resort", () => {
    const english =
      "A long English description of the same novel, written for every edition of the work.";
    assert.deepEqual(resolveDescription({ edition: spanish, work: english }), {
      description: english,
      descriptionSource: "OPEN_LIBRARY",
    });
    const shelfwise = { description: `${german} Ein Roman über Mut.`, checked: true };
    const approved = resolveDescription({ edition: french, shelfwise });
    assert.equal("descriptionSource" in approved && approved.descriptionSource, "SHELFWISE");
    assert.deepEqual(
      resolveDescription({ edition: cutOff, shelfwise: { ...shelfwise, checked: false } }),
      {
        description: cutOff,
        descriptionSource: "OPEN_LIBRARY",
        flawed: true,
      },
    );
  });
});
