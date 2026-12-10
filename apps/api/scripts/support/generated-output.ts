import { readFileSync, writeFileSync } from "node:fs";

const repoFile = (path: string) => new URL(`../../../../${path}`, import.meta.url);

/** Writes a result file under search-eval/, the record a measurement run leaves behind. */
export function writeEvalResults(name: string, data: unknown): void {
  writeFileSync(repoFile(`search-eval/${name}`), `${JSON.stringify(data, null, 2)}\n`);
}

export const markdownRow = (cells: (string | number)[]) => `| ${cells.join(" | ")} |`;

export const today = () => new Date().toISOString().slice(0, 10);

/**
 * Replaces the generated block between `<!-- name:start -->` and `<!-- name:end -->` in a
 * doc under docs/, so a run keeps the published numbers current. The markers must exist:
 * a doc that lost them is an error, never a silent append.
 */
export function writeGeneratedBlock(doc: string, name: string, lines: string[], what = name) {
  const url = repoFile(`docs/${doc}`);
  const start = `<!-- ${name}:start -->`;
  const end = `<!-- ${name}:end -->`;
  const text = readFileSync(url, "utf8");
  if (!text.includes(start) || !text.includes(end)) {
    throw new Error(`docs/${doc} lost its ${what} markers`);
  }
  const block = [start, "", ...lines, "", end].join("\n");
  writeFileSync(
    url,
    text.slice(0, text.indexOf(start)) + block + text.slice(text.indexOf(end) + end.length),
  );
}

/** Reads a labelled query file under search-eval/. */
export function readEvalLabels<T>(name: string): T {
  return JSON.parse(readFileSync(repoFile(`search-eval/${name}`), "utf8")) as T;
}
