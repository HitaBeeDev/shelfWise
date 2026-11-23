import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import {
  giftClaimsSchema,
  giftClaimTokenSchema,
  sharedWishlistSchema,
  wishlistListSchema,
  wishlistsSchema,
} from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";
import { signedInAs } from "./setup/sign-in.js";

/**
 * ★ Wishlists (CHECKLIST 25.6): the heart's main list, named lists, notes, moving between
 * lists, sharing by link; per reader and per edition, newest first, idempotent, today's
 * price and stock, withdrawn books hidden, gone with the account.
 */
describe("wishlist (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let signedIn: string | null = null;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workId = randomUUID();
  const [reader, other] = [randomUUID(), randomUUID()];
  const [paperback, hardcover, withdrawn, german] = [
    randomUUID(),
    randomUUID(),
    randomUUID(),
    randomUUID(),
  ];
  const books = [paperback, hardcover, withdrawn, german];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedIn ? { id: signedIn, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.genre.create({ data: { id: genreId, slug: `wl-${tag}`, name: "WL genre" } });
    await prisma.work.create({ data: { id: workId, title: "WL" } });
    for (const [i, id] of books.entries()) {
      await prisma.product.create({
        data: {
          id,
          slug: `wl-${tag}-${i}`,
          isbn: testIsbn(),
          workId,
          genreId,
          title: `WL ${i}`,
          description: "Wishlist fixture",
          publisher: "Test",
          format: i === 1 ? "HARDCOVER" : "PAPERBACK",
          language: id === german ? "de" : "en",
          pages: 100,
          publishedYear: 2000,
          priceCents: 1000 + i * 1000,
          stock: 2,
          isActive: id !== withdrawn,
        },
      });
    }
    await prisma.user.createMany({
      data: [
        { id: reader, email: `wl-${tag}@example.test`, name: "Wanda Reader" },
        { id: other, email: `wl-${tag}-2@example.test`, name: "O" },
      ],
    });
  }, 60_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.user.deleteMany({ where: { id: { in: [reader, other] } } });
      await prisma.product.deleteMany({ where: { id: { in: books } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  beforeEach(() => {
    signedIn = reader;
  });

  const api = () => request(app.getHttpServer());
  const lists = async () =>
    wishlistsSchema.parse((await api().get("/api/v1/account/wishlists").expect(200)).body).lists;
  const main = async () => (await lists()).find((l) => l.isDefault)!;
  const heart = (productId: string) => api().post("/api/v1/account/wishlist").send({ productId });
  const create = async (name: string) =>
    wishlistListSchema.parse(
      (await api().post("/api/v1/account/wishlists").send({ name }).expect(201)).body,
    );
  const itemsPath = (listId: string) => `/api/v1/account/wishlists/${listId}/items`;
  const clear = () => prisma.wishlist.deleteMany({ where: { userId: { in: [reader, other] } } });

  afterEach(clear);

  it("signed-in only; unknown and withdrawn books are a 404", async () => {
    signedIn = null;
    await api().get("/api/v1/account/wishlists").expect(401);
    await heart(paperback).expect(401);
    await api().delete(`/api/v1/account/wishlist/${paperback}`).expect(401);
    await api().post("/api/v1/account/wishlists").send({ name: "X" }).expect(401);
    signedIn = reader;
    await heart(randomUUID()).expect(404);
    await heart("nope").expect(404);
    await heart(withdrawn).expect(404);
  });

  it("the heart saves to a main list made on first use, newest first, idempotently", async () => {
    expect(await lists()).toEqual([]);
    await heart(paperback).expect(204);
    await heart(hardcover).expect(204);
    await heart(paperback).expect(204);
    const [list] = await lists();
    expect(list).toMatchObject({ name: "Wishlist", isDefault: true, shareToken: null });
    expect(list!.items.map((i) => [i.book.id, i.book.priceCents, i.note])).toEqual([
      [hardcover, 2000, null],
      [paperback, 1000, null],
    ]);
    // Two first saves at once still make one main list.
    signedIn = other;
    await Promise.all([heart(paperback), heart(hardcover)]);
    expect((await lists()).filter((l) => l.isDefault)).toHaveLength(1);
  });

  it("★ named lists: unique names, notes, moving (merging), and the heart removes from all", async () => {
    const gifts = await create("Gifts for Tom");
    await api().post("/api/v1/account/wishlists").send({ name: " gifts for tom " }).expect(409);
    await api()
      .post(itemsPath(gifts.id))
      .send({ productId: paperback, note: " Hardcover? " })
      .expect(204);
    await heart(paperback);
    await heart(hardcover);
    const mainId = (await main()).id;
    expect((await lists()).map((l) => l.name)).toEqual(["Wishlist", "Gifts for Tom"]);
    expect((await lists())[1]!.items[0]!.note).toBe("Hardcover?");

    // Notes: set, then "" clears.
    await api()
      .patch(`${itemsPath(mainId)}/${hardcover}`)
      .send({ note: "For the train" })
      .expect(204);
    expect((await main()).items.find((i) => i.book.id === hardcover)!.note).toBe("For the train");
    await api()
      .patch(`${itemsPath(mainId)}/${hardcover}`)
      .send({ note: "" })
      .expect(204);
    expect((await main()).items.find((i) => i.book.id === hardcover)!.note).toBeNull();

    // Move hardcover to Gifts; move paperback onto Gifts too, where it is already: merged,
    // the note there stays.
    await api()
      .patch(`${itemsPath(mainId)}/${hardcover}`)
      .send({ moveTo: gifts.id })
      .expect(204);
    await api()
      .patch(`${itemsPath(mainId)}/${paperback}`)
      .send({ moveTo: gifts.id })
      .expect(204);
    const after = await lists();
    expect(after[0]!.items).toEqual([]);
    expect(after[1]!.items.map((i) => [i.book.id, i.note])).toEqual([
      [hardcover, null],
      [paperback, "Hardcover?"],
    ]);
    await api()
      .patch(`${itemsPath(mainId)}/${paperback}`)
      .send({ note: "x" })
      .expect(404);

    // The heart takes a book off every list.
    await heart(paperback);
    await api().delete(`/api/v1/account/wishlist/${paperback}`).expect(204);
    expect((await lists()).flatMap((l) => l.items.map((i) => i.book.id))).toEqual([hardcover]);

    // Rename, delete; the main list can't go.
    await api().patch(`/api/v1/account/wishlists/${gifts.id}`).send({ name: "Tom" }).expect(200);
    await api().delete(`/api/v1/account/wishlists/${mainId}`).expect(409);
    await api().delete(`/api/v1/account/wishlists/${gifts.id}`).expect(204);
    await api().delete(`/api/v1/account/wishlists/${gifts.id}`).expect(204);
    expect((await lists()).map((l) => l.name)).toEqual(["Wishlist"]);
  });

  it("★ shares by link: first name only, a new link each time, dead once stopped", async () => {
    const list = await create("Birthday");
    await api().post(itemsPath(list.id)).send({ productId: paperback, note: "Any edition" });
    await api().post(itemsPath(list.id)).send({ productId: withdrawn }).expect(404);
    const share = async (shared: boolean) =>
      wishlistListSchema.parse(
        (await api().patch(`/api/v1/account/wishlists/${list.id}`).send({ shared }).expect(200))
          .body,
      ).shareToken;
    const token = (await share(true))!;
    expect(token).toMatch(/^[A-Za-z0-9_-]{32}$/);

    signedIn = null; // anyone with the link
    const seen = sharedWishlistSchema.parse(
      (await api().get(`/api/v1/wishlists/shared/${token}`).expect(200)).body,
    );
    expect(seen).toEqual({
      name: "Birthday",
      owner: "Wanda",
      items: [
        expect.objectContaining({
          note: "Any edition",
          book: expect.objectContaining({ id: paperback }) as unknown,
        }),
      ],
    });

    signedIn = reader;
    const second = await share(true);
    expect(second).not.toBe(token);
    await api().get(`/api/v1/wishlists/shared/${token}`).expect(404);
    expect(await share(false)).toBeNull();
    await api().get(`/api/v1/wishlists/shared/${second}`).expect(404);
    await api().get("/api/v1/wishlists/shared/not-a-token").expect(404);
  });

  it("is per reader: another reader's list is a 404, and lists go with the account", async () => {
    const mine = await create("Mine");
    signedIn = other;
    await api().post(itemsPath(mine.id)).send({ productId: paperback }).expect(404);
    await api().patch(`/api/v1/account/wishlists/${mine.id}`).send({ shared: true }).expect(404);
    await api().delete(`/api/v1/account/wishlists/${mine.id}`).expect(204); // idempotent no-op
    signedIn = reader;
    expect((await lists()).map((l) => l.name)).toContain("Mine");
    // Moving to someone else's list is refused too.
    await heart(paperback);
    const otherList = await prisma.wishlist.create({
      data: { userId: other, name: "Theirs" },
      select: { id: true },
    });
    await api()
      .patch(`${itemsPath((await main()).id)}/${paperback}`)
      .send({ moveTo: otherList.id })
      .expect(404);
  });

  it("★ saves the title in any format: one entry, the best format now, same language only", async () => {
    await heart(paperback);
    // Saving the hardcover as "any format" folds the paperback entry into it.
    await api()
      .post("/api/v1/account/wishlist")
      .send({ productId: hardcover, anyFormat: true })
      .expect(204);
    const first = (await main()).items;
    expect(first).toHaveLength(1);
    let entry = first[0];
    expect(entry).toMatchObject({ productId: hardcover, anyFormat: true });
    // Shown and bought as the cheapest format in stock: the paperback (10 € vs 20 €).
    expect(entry!.book.id).toBe(paperback);
    expect(entry!.formats.map((f) => f.id)).toEqual([paperback, hardcover]);

    // The paperback is covered now: saving it again adds nothing. The German edition is
    // another language, so it's its own entry.
    await heart(paperback);
    await heart(german);
    expect((await main()).items.map((i) => i.productId)).toEqual([german, hardcover]);

    // Sold out: the next best format takes over.
    await prisma.product.update({ where: { id: paperback }, data: { stock: 0 } });
    try {
      entry = (await main()).items.find((i) => i.productId === hardcover);
      expect(entry!.book.id).toBe(hardcover);
    } finally {
      await prisma.product.update({ where: { id: paperback }, data: { stock: 2 } });
    }

    // Back to "this edition": the saved hardcover again.
    const mainId = (await main()).id;
    await api()
      .patch(`${itemsPath(mainId)}/${hardcover}`)
      .send({ anyFormat: false })
      .expect(204);
    entry = (await main()).items.find((i) => i.productId === hardcover);
    expect(entry).toMatchObject({ anyFormat: false, formats: [] });
    expect(entry!.book.id).toBe(hardcover);

    // The heart on the paperback removes an any-format entry of its title, not the German one.
    await api()
      .patch(`${itemsPath(mainId)}/${hardcover}`)
      .send({ anyFormat: true })
      .expect(204);
    await api().delete(`/api/v1/account/wishlist/${paperback}`).expect(204);
    expect((await main()).items.map((i) => i.productId)).toEqual([german]);
  });

  it("★ gift lists: buyers see what's bought, the owner never does (CHECKLIST 25.6)", async () => {
    const list = await create("Birthday gifts");
    await api().post(itemsPath(list.id)).send({ productId: paperback });
    await api().post(itemsPath(list.id)).send({ productId: hardcover });
    const token = wishlistListSchema.parse(
      (await api().patch(`/api/v1/account/wishlists/${list.id}`).send({ shared: true }).expect(200))
        .body,
    ).shareToken!;
    const claimsPath = `/api/v1/wishlists/shared/${token}/claims`;
    const claims = async () =>
      giftClaimsSchema.parse((await api().get(claimsPath).expect(200)).body);

    // A guest with the link marks the paperback; the first mark wins.
    signedIn = null;
    expect(await claims()).toEqual({ hidden: false, claims: [] });
    const { claimToken } = giftClaimTokenSchema.parse(
      (await api().post(claimsPath).send({ productId: paperback, buyerName: " Tom " }).expect(201))
        .body,
    );
    await api().post(claimsPath).send({ productId: paperback }).expect(409);
    await api().post(claimsPath).send({ productId: withdrawn }).expect(404);
    expect((await claims()).claims).toEqual([
      expect.objectContaining({ productId: paperback, buyerName: "Tom" }),
    ]);

    // Another signed-in reader sees it too.
    signedIn = other;
    expect((await claims()).claims).toHaveLength(1);

    // The owner: hidden on the shared page, can't claim, and nothing on their own screens.
    signedIn = reader;
    expect(await claims()).toEqual({ hidden: true, claims: [] });
    await api().post(claimsPath).send({ productId: hardcover }).expect(403);
    const own = await api().get("/api/v1/account/wishlists").expect(200);
    expect(JSON.stringify(own.body)).not.toContain("Tom");

    // Only the buyer's token takes the mark back.
    signedIn = null;
    await api()
      .post(`${claimsPath}/${paperback}/release`)
      .send({ claimToken: "x".repeat(32) })
      .expect(404);
    await api().post(`${claimsPath}/${paperback}/release`).send({ claimToken }).expect(204);
    expect((await claims()).claims).toEqual([]);

    // Switching to "any format" folds the paperback into the hardcover: the mark comes along.
    await api().post(claimsPath).send({ productId: paperback }).expect(201);
    signedIn = reader;
    await api()
      .patch(`${itemsPath(list.id)}/${hardcover}`)
      .send({ anyFormat: true })
      .expect(204);
    signedIn = null;
    expect((await claims()).claims.map((c) => c.productId)).toEqual([hardcover]);

    // A mark goes with its entry; a revoked link stops everything.
    signedIn = reader;
    await api()
      .delete(`${itemsPath(list.id)}/${hardcover}`)
      .expect(204);
    signedIn = null;
    expect((await claims()).claims).toEqual([]);
    signedIn = reader;
    await api().patch(`/api/v1/account/wishlists/${list.id}`).send({ shared: false }).expect(200);
    signedIn = null;
    await api().get(claimsPath).expect(404);
  });

  it("hides a book once it's withdrawn", async () => {
    await heart(paperback);
    await prisma.product.update({ where: { id: paperback }, data: { isActive: false } });
    try {
      expect((await main()).items).toEqual([]);
    } finally {
      await prisma.product.update({ where: { id: paperback }, data: { isActive: true } });
    }
  });
});
