import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const maxLines = 99;
const sourceFile = /\.(?:[cm]?[jt]sx?|prisma|sql|sh|py)$/;
const excluded = new Set([
  ".git",
  ".turbo",
  "coverage",
  "dist",
  "node_modules",
  "prisma/migrations",
  "src/generated",
]);

async function* backendSources(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    const name = relative(root, path);
    if (excluded.has(name) || entry.name === "node_modules") continue;
    if (entry.isDirectory()) yield* backendSources(path);
    else if (entry.isFile() && sourceFile.test(name)) yield path;
  }
}

function physicalLines(source) {
  if (source.length === 0) return 0;
  const lines = source.split(/\r\n|\n|\r/);
  return lines.length - Number(lines.at(-1) === "");
}

const files = [];
for await (const path of backendSources(root)) {
  files.push({ name: relative(root, path), count: physicalLines(await readFile(path, "utf8")) });
}
files.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

const violating = files.filter(({ count }) => count > maxLines);
for (const { name, count } of violating) {
  console.error(`${name}: ${count} lines (maximum ${maxLines})`);
}
const largest = files[0];
if (largest) console.log(`Largest source file: ${largest.name} (${largest.count} lines)`);
console.log(
  `Checked ${files.length} backend source files. ${violating.length} exceed ${maxLines} lines.`,
);
if (violating.length) process.exitCode = 1;
