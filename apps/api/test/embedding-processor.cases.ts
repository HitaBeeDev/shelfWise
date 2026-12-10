import { randomUUID } from "node:crypto";

import { EMBEDDING_MODEL_KEY } from "../src/embeddings/model-id.js";
import { EmbeddingsQueue } from "../src/queues/embeddings.queue.js";
import type { EmbeddingJobsFixture } from "./embedding-jobs.fixture.js";

export function embeddingProcessorCases(fixture: EmbeddingJobsFixture) {
  const { book, stored, currentHash, tag, fake } = fixture;

  it("★ embeds a new book: the vector with its model and the hash of its text", async () => {
    const id = await book();
    expect(await fixture.jobs.embed(id)).toBe("embedded");
    expect(await stored(id)).toMatchObject({
      model: EMBEDDING_MODEL_KEY,
      contentHash: await currentHash(id),
      dims: 384,
    });
  });

  it("re-embeds after the text changed, and skips a book whose vector is current", async () => {
    const id = await book();
    await fixture.jobs.embed(id);
    const before = await stored(id);
    const calls = fake.calls;
    expect(await fixture.jobs.embed(id)).toBe("unchanged");
    expect(fake.calls).toBe(calls); // the model wasn't even asked

    await fixture.prisma.product.update({ where: { id }, data: { title: `Renamed ${tag}` } });
    expect(await fixture.jobs.embed(id)).toBe("embedded");
    const after = await stored(id);
    expect(after!.contentHash).toBe(await currentHash(id));
    expect(after!.contentHash).not.toBe(before!.contentHash);
    expect(after!.first).not.toBe(before!.first);
  });

  it("re-embeds every vector from another model", async () => {
    const id = await book();
    await fixture.jobs.embed(id);
    await fixture.prisma.$executeRaw`
      UPDATE product_embeddings SET model = 'old-model@64' WHERE product_id = ${id}::uuid`;
    expect(await fixture.app.get(EmbeddingsQueue).enqueueIfChanged([id])).toEqual([id]);
    expect(await fixture.jobs.embed(id)).toBe("embedded");
    expect((await stored(id))!.model).toBe(EMBEDDING_MODEL_KEY);
  });

  it("a job queued before an edit embeds the text as it is now", async () => {
    const id = await book();
    const queuedHash = await currentHash(id);
    await fixture.prisma.product.update({
      where: { id },
      data: { description: "Rewritten blurb." },
    });
    await fixture.jobs.run({
      name: "embed-book",
      data: { productId: id, contentHash: queuedHash },
    });
    expect((await stored(id))!.contentHash).toBe(await currentHash(id));
  });

  it("is done for a deleted book", async () => {
    expect(await fixture.jobs.embed(randomUUID())).toBe("deleted");
  });
}
