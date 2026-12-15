/**
 * On Vercel only: deletes ONNX Runtime's binaries for other platforms before `next build`,
 * so the API route's trace keeps just Linux x64. All of them are ~290 MB, past Vercel's
 * 250 MB function limit; Next's outputFileTracingExcludes doesn't reach them under
 * Turbopack. Never runs locally, where they belong to the developer's machine.
 */
import { rmSync } from "node:fs";
import path from "node:path";

import { onnxRuntimeDir } from "./onnx-runtime-dir.mjs";

// VERCEL_ENV, not VERCEL: turbo passes only declared variables to the build (turbo.json).
if (process.env.VERCEL_ENV) {
  const bin = path.join(onnxRuntimeDir(), "bin/napi-v6");
  for (const target of ["darwin", "win32", "linux/arm64"]) {
    rmSync(path.join(bin, target), { recursive: true, force: true });
  }
  console.log(`Kept only linux/x64 of ONNX Runtime in ${bin}`);
}
