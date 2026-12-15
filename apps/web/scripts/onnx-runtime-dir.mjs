import { existsSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

/** The package's own folder: walks up from its entry file to the package.json naming it. */
function packageDir(/** @type {string} */ from, /** @type {string} */ name) {
  let dir = path.dirname(createRequire(from).resolve(name));
  while (dir !== path.dirname(dir)) {
    const manifest = path.join(dir, "package.json");
    if (existsSync(manifest) && JSON.parse(readFileSync(manifest, "utf8")).name === name) {
      return realpathSync(dir);
    }
    dir = path.dirname(dir);
  }
  throw new Error(`${name} not found from ${from}`);
}

/**
 * Where ONNX Runtime (the search model's engine) is installed, as the API resolves it:
 * through @huggingface/transformers. Found by Node's own resolution, not a guessed
 * node_modules path: pnpm's store layout differs between machines (Vercel's pnpm 12).
 * Shared by next.config.ts (tracing) and prune-onnx-binaries.mts.
 * @returns {string}
 */
export function onnxRuntimeDir() {
  return packageDir(path.join(transformersDir(), "package.json"), "onnxruntime-node");
}

function transformersDir() {
  const api = new URL("../../api/package.json", import.meta.url).pathname;
  return packageDir(api, "@huggingface/transformers");
}

/**
 * pnpm's link next to @huggingface/transformers through which it `require`s
 * onnxruntime-node (…/node_modules/@huggingface/transformers → …/node_modules/onnxruntime-node).
 * The tracer doesn't follow that require, so the deployment must include the link too.
 * @returns {string}
 */
export function onnxRuntimeLink() {
  return path.join(transformersDir(), "../../onnxruntime-node");
}

/**
 * onnxruntime-common, which @huggingface/transformers imports without declaring it, so
 * Node finds it through pnpm's shared link folder (.pnpm/node_modules). Returns the link
 * and the package it points to; the tracer misses both (and the package's CommonJS build).
 * @returns {{ link: string, dir: string }}
 */
export function onnxRuntimeCommon() {
  const transformers = transformersDir();
  const store = transformers.slice(0, transformers.lastIndexOf(`${path.sep}.pnpm${path.sep}`) + 6);
  const link = path.join(store, "node_modules", "onnxruntime-common");
  return { link, dir: realpathSync(link) };
}
