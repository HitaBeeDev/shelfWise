import { existsSync, readdirSync, readFileSync } from "node:fs";

/**
 * Migration hygiene (docs/DATABASE.md): every schema change is a named migration with
 * real SQL, and nothing in the repo runs `prisma db push`.
 */
const root = new URL("../../../", import.meta.url);
const migrationsDir = new URL("apps/api/prisma/migrations/", root);

const migrations = readdirSync(migrationsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

describe("prisma migrations", () => {
  it("exist", () => {
    expect(migrations.length).toBeGreaterThan(0);
  });

  it.each(migrations)("%s is named <timestamp>_<snake_case_description>", (name) => {
    expect(name).toMatch(/^\d{14}_[a-z][a-z0-9_]*$/);
    // A leftover from checking for drift, not a real schema change.
    expect(name).not.toMatch(/drift_check/);
  });

  it.each(migrations)("%s contains SQL", (name) => {
    const file = new URL(`${name}/migration.sql`, migrationsDir);
    expect(existsSync(file)).toBe(true);
    const sql = readFileSync(file, "utf8");
    expect(sql).not.toContain("This is an empty migration");
    expect(sql.replace(/--.*$/gm, "").trim()).not.toBe("");
  });

  it("has no package script that runs prisma db push", () => {
    for (const pkg of ["package.json", "apps/api/package.json"]) {
      const { scripts = {} } = JSON.parse(readFileSync(new URL(pkg, root), "utf8")) as {
        scripts?: Record<string, string>;
      };
      for (const command of Object.values(scripts)) expect(command).not.toMatch(/db\s+push/);
    }
  });
});
