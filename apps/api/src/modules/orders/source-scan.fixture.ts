import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

/* Reads src/ as text, so architecture rules can be checked like any other behaviour. */

export function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "generated" ? [] : sources(path);
    // Specs and their fixtures are test code, never built or shipped.
    return name.endsWith(".ts") && !/\.(spec|fixture)\.ts$/.test(name) ? [path] : [];
  });
}

/** The code without comments, so docs quoting the rule don't count. */
export function code(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

/** The text from `open` (a "(" or "{" at `start`) to its matching close. */
export function balanced(text: string, start: number): string {
  const open = text[start]!;
  const close = open === "(" ? ")" : "}";
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === open) depth++;
    else if (text[i] === close && --depth === 0) return text.slice(start, i + 1);
  }
  return text.slice(start);
}

/** The `data: { … }` objects inside each `order.<method>(…)` call. */
export function orderCallData(source: string, methods: string): string[] {
  const calls = [...source.matchAll(new RegExp(`\\border\\.(?:${methods})\\(`, "g"))];
  return calls.flatMap((m) => {
    const args = balanced(source, m.index + m[0].length - 1);
    return [...args.matchAll(/\b(?:data|update|create)\s*:\s*\{/g)].map((d) =>
      balanced(args, d.index + d[0].length - 1),
    );
  });
}
