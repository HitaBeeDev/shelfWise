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
  const api = new URL("../../api/package.json", import.meta.url).pathname;
  const transformers = packageDir(api, "@huggingface/transformers");
  return packageDir(path.join(transformers, "package.json"), "onnxruntime-node");
}
