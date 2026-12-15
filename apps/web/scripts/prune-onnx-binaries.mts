/**
 * On Vercel only: deletes ONNX Runtime's binaries for other platforms before `next build`,
 * so the API route's trace keeps just Linux x64. All of them are ~290 MB, past Vercel's
 * 250 MB function limit; Next's outputFileTracingExcludes doesn't reach them under
 * Turbopack. Never runs locally, where they belong to the developer's machine.
 */
import { readdirSync, rmSync } from "node:fs";
import path from "node:path";

if (process.env.VERCEL) {
  const store = path.join(import.meta.dirname, "../../../node_modules/.pnpm");
  for (const entry of readdirSync(store).filter((name) => name.startsWith("onnxruntime-node@"))) {
    const bin = path.join(store, entry, "node_modules/onnxruntime-node/bin/napi-v6");
    for (const target of ["darwin", "win32", "linux/arm64"]) {
      rmSync(path.join(bin, target), { recursive: true, force: true });
    }
    console.log(`Kept only linux/x64 of ${entry}`);
  }
}
