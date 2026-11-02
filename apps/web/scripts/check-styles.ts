/**
 * The styling rule: every style lives in its component. `globals.css` may hold only
 * CSS variable tokens and bare resets (`html`, `body`, `*`). No utility classes,
 * component styles, `@apply`, `@layer`, `@utility` or `@keyframes`.
 *
 * Usage: node scripts/check-styles.ts [path/to/globals.css]
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import postcss, { type ChildNode, type Container } from "postcss";

const SRC_DIR = "src";
const GLOBALS = join(SRC_DIR, "app", "globals.css");

/** Tailwind directives that configure the build without emitting styles. */
const CONFIG_AT_RULES = new Set(["custom-variant", "source"]);

/** Selectors that may only declare custom properties (plus `color-scheme`). */
const TOKEN_SELECTOR = /^(:root(\[[^\]]+\]|:not\([^)]+\))*|\[data-theme=["']?\w+["']?\]|\.dark)$/;

/** Bare reset selectors, which may declare anything. */
const RESET_SELECTOR = /^(html|body|\*|\*::before|\*::after|::before|::after|::backdrop)$/;

function checkNodes(nodes: ChildNode[], file: string, errors: string[]): void {
  for (const node of nodes) {
    const at = `${file}:${node.source?.start?.line ?? "?"}`;

    if (node.type === "comment") continue;

    if (node.type === "decl") {
      errors.push(`${at} top-level declaration "${node.prop}" is not allowed`);
      continue;
    }

    if (node.type === "atrule") {
      if (node.name === "import") {
        if (!/^["']tailwindcss(\/[\w./-]+)?["']/.test(node.params)) {
          errors.push(`${at} only Tailwind may be imported, found @import ${node.params}`);
        }
      } else if (node.name === "theme") {
        checkCustomPropsOnly(node, "@theme", file, errors);
      } else if (node.name === "media") {
        checkNodes(node.nodes ?? [], file, errors);
      } else if (!CONFIG_AT_RULES.has(node.name)) {
        errors.push(`${at} @${node.name} is not allowed in globals.css`);
      }
      continue;
    }

    // node.type === "rule"
    const selectors = node.selectors.map((s) => s.trim());
    if (selectors.every((s) => RESET_SELECTOR.test(s))) {
      checkNoNesting(node, file, errors);
    } else if (selectors.every((s) => TOKEN_SELECTOR.test(s))) {
      checkCustomPropsOnly(node, node.selector, file, errors, ["color-scheme"]);
    } else {
      errors.push(
        `${at} selector "${node.selector}" is not a token block or a bare reset (html, body, *). ` +
          "Put the style in its component as Tailwind classes.",
      );
    }
  }
}

function checkCustomPropsOnly(
  container: Container,
  label: string,
  file: string,
  errors: string[],
  allowedProps: string[] = [],
): void {
  for (const child of container.nodes ?? []) {
    const at = `${file}:${child.source?.start?.line ?? "?"}`;
    if (child.type === "comment") continue;
    if (
      child.type === "decl" &&
      (child.prop.startsWith("--") || allowedProps.includes(child.prop))
    ) {
      continue;
    }
    const what =
      child.type === "decl"
        ? `"${child.prop}"`
        : child.type === "atrule"
          ? `@${child.name}`
          : "a nested rule";
    errors.push(`${at} ${label} may only declare CSS variables, found ${what}`);
  }
}

function checkNoNesting(container: Container, file: string, errors: string[]): void {
  for (const child of container.nodes ?? []) {
    if (child.type === "rule" || child.type === "atrule") {
      const at = `${file}:${child.source?.start?.line ?? "?"}`;
      errors.push(`${at} resets may not contain nested rules or at-rules`);
    }
  }
}

/** Any other plain stylesheet is a global stylesheet in disguise. CSS Modules are scoped, so they pass. */
function findStrayStylesheets(dir: string, globals: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: "utf8" })
    .map((entry) => join(dir, entry))
    .filter((path) => path.endsWith(".css") && !path.endsWith(".module.css") && path !== globals);
}

const target = process.argv[2] ?? GLOBALS;
const file = relative(process.cwd(), target);
const errors: string[] = [];

checkNodes(postcss.parse(readFileSync(target, "utf8"), { from: target }).nodes, file, errors);

if (target === GLOBALS) {
  for (const stray of findStrayStylesheets(SRC_DIR, GLOBALS)) {
    errors.push(
      `${stray} global stylesheets are not allowed; use Tailwind classes in the component`,
    );
  }
}

if (errors.length > 0) {
  console.error(
    `✖ Styling rule broken (${errors.length}):\n${errors.map((e) => `  ${e}`).join("\n")}`,
  );
  process.exit(1);
}
console.log(`✔ ${file} holds only tokens and resets`);
