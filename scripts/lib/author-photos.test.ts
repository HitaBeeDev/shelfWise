import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { BookSeed } from "@shelfwise/shared";

import {
  authorPhotosQuery,
  catalogAuthorKeys,
  type CommonsPage,
  commonsFileName,
  commonsInfoUrl,
  fileTitle,
  photoFromCommons,
  photosByAuthor,
  plainText,
  reusableLicence,
  withAuthorPhotos,
} from "./author-photos.ts";

const page = (
  title: string,
  licence: string,
  artist = '<a href="//commons.wikimedia.org/wiki/User:Jane">Jane&nbsp;Doe</a>',
): CommonsPage => ({
  title,
  imageinfo: [
    {
      thumburl: `https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/${encodeURIComponent(title)}/400px.jpg`,
      thumbwidth: 400,
      thumbheight: 533,
      descriptionurl: `https://commons.wikimedia.org/wiki/${encodeURIComponent(title)}`,
      extmetadata: {
        LicenseShortName: { value: licence },
        LicenseUrl: { value: "http://creativecommons.org/licenses/by-sa/4.0" },
        Artist: { value: artist },
      },
    },
  ],
});

describe("author photos from Wikidata + Commons", () => {
  it("asks Wikidata only for Open Library author keys", () => {
    assert.match(authorPhotosQuery(["OL382549A"]), /VALUES \?ol \{ "OL382549A" \}/);
    assert.throws(() => authorPhotosQuery(['OL1A" } . ?x ?y ?z . {']), /Not an Open Library/);
  });

  it("reads the Commons file name from a P18 value", () => {
    assert.equal(
      commonsFileName(
        "http://commons.wikimedia.org/wiki/Special:FilePath/Haruki%20Murakami_2009.jpg",
      ),
      "Haruki Murakami 2009.jpg",
    );
    assert.equal(commonsFileName("http://example.com/x.jpg"), null);
    assert.equal(fileTitle("ursula_le guin.jpg"), "File:Ursula le guin.jpg");
    assert.match(commonsInfoUrl(["A b.jpg"]), /titles=File%3AA\+b\.jpg/);
  });

  it("keeps free licences only", () => {
    assert.equal(reusableLicence("CC BY-SA 4.0"), "CC BY-SA 4.0");
    assert.equal(reusableLicence("CC BY 2.0"), "CC BY 2.0");
    assert.equal(reusableLicence("CC BY-SA 3.0 DE"), "CC BY-SA 3.0 de");
    assert.equal(reusableLicence("CC0"), "CC0");
    assert.equal(reusableLicence("Public domain"), "Public domain");
    assert.equal(reusableLicence("PD-US"), "Public domain");
    for (const no of ["CC BY-NC-SA 2.0", "CC BY-ND 4.0", "GFDL", "Fair use", ""]) {
      assert.equal(reusableLicence(no), null, no);
    }
  });

  it("turns Commons' HTML artist into plain text", () => {
    assert.equal(plainText('<span class="fn">Fl&#228;che &amp; <b>Co</b></span>'), "Fläche & Co");
    assert.equal(
      plainText("Phillip Leonian [ 1 ] from World-Telegram. [2]"),
      "Phillip Leonian from World-Telegram.",
    );
    const long = photoFromCommons(page("File:L.jpg", "CC0", "word ".repeat(80)))!.credit!;
    assert.ok(long.length <= 200 && long.endsWith("word…"), long);
  });

  it("stores the thumbnail with credit, licence and source", () => {
    assert.deepEqual(photoFromCommons(page("File:Jane.jpg", "CC BY-SA 4.0")), {
      url: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/File%3AJane.jpg/400px.jpg",
      width: 400,
      height: 533,
      credit: "Jane Doe",
      licence: "CC BY-SA 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File%3AJane.jpg",
    });
  });

  it("drops CC BY without a credit, missing files and other hosts; public domain needs none", () => {
    assert.equal(photoFromCommons(page("File:A.jpg", "CC BY 4.0", "")), null);
    assert.equal(photoFromCommons({ title: "File:B.jpg", missing: true }), null);
    const elsewhere = page("File:C.jpg", "CC0");
    elsewhere.imageinfo![0]!.thumburl = "https://evil.example/c.jpg";
    assert.equal(photoFromCommons(elsewhere), null);
    // Newer thumbnails come from thumb.wikimedia.org with tracking parameters: kept, cleaned.
    const newer = page("File:E.jpg", "CC0");
    newer.imageinfo![0]!.thumburl =
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1a/E.jpg/500px-E.jpg?utm_source=commons.wikimedia.org";
    assert.equal(
      photoFromCommons(newer)?.url,
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1a/E.jpg/500px-E.jpg",
    );
    assert.equal(photoFromCommons(page("File:D.jpg", "Public domain", ""))?.credit, null);
  });

  it("picks the first usable picture per author, by file name", () => {
    const rows = [
      { ol: { value: "OL1A" }, image: { value: ".../Special:FilePath/B.jpg" } },
      { ol: { value: "OL1A" }, image: { value: ".../Special:FilePath/A.jpg" } },
      { ol: { value: "OL2A" }, image: { value: ".../Special:FilePath/C.jpg" } },
    ];
    const photos = photosByAuthor(rows, [
      page("File:A.jpg", "CC BY-NC 2.0"),
      page("File:B.jpg", "CC BY 2.0"),
      page("File:C.jpg", "Fair use"),
    ]);
    assert.deepEqual([...photos.keys()], ["OL1A"]);
    assert.match(photos.get("OL1A")!.url, /File%3AB\.jpg/);
  });

  it("puts the photo on every credit of that author", () => {
    const photo = photoFromCommons(page("File:Jane.jpg", "CC0"))!;
    const books = [
      {
        authors: [
          { name: "Jane", openLibraryKey: "OL1A", role: "AUTHOR", photo: null },
          { name: "Tom", openLibraryKey: null, role: "TRANSLATOR", photo: null },
        ],
      },
    ] as unknown as BookSeed[];
    const [book] = withAuthorPhotos(books, new Map([["OL1A", photo]]));
    assert.deepEqual(
      book!.authors.map((a) => a.photo),
      [photo, null],
    );
    assert.deepEqual(catalogAuthorKeys(books), ["OL1A"]);
  });
});
