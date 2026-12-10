import { setup } from "./personal-shelves.fixture.js";

describe("personal shelves (database) · series integrity", () => {
  const fixture = setup();
  const { work } = fixture;

  it("the database keeps series number and series together", async () => {
    // A number needs a series. (No number in a series is fine since a
    // companion book.)
    await expect(
      fixture.prisma.$executeRaw`UPDATE works SET series_id = NULL WHERE id = ${work.s3}::uuid`,
    ).rejects.toThrow(/works_series_position_needs_series/);
    // A box set holds numbers instead of having one; a reading place is only for volumes.
    await expect(
      fixture.prisma
        .$executeRaw`UPDATE works SET series_covers = '{1,2}' WHERE id = ${work.s3}::uuid`,
    ).rejects.toThrow(/works_series_covers_box_set/);
    await expect(
      fixture.prisma
        .$executeRaw`UPDATE works SET series_reading_position = 0 WHERE id = ${work.s3}::uuid`,
    ).rejects.toThrow(/works_series_reading_position_volume/);
    await expect(
      fixture.prisma.$executeRaw`UPDATE works SET series_position = 0 WHERE id = ${work.s3}::uuid`,
    ).rejects.toThrow(/works_series_position_positive/);
    await expect(
      fixture.prisma.work.update({ where: { id: work.s3 }, data: { seriesPosition: 2 } }),
    ).rejects.toThrow(/Unique constraint/);
  });
});
