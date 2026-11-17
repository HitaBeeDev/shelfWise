import { defineConfig } from "tsup";

// Both formats so CommonJS and ESM consumers can import it without a bundler step.
export default defineConfig((options) => ({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  dts: true,
  // Only for one-off builds. `pnpm dev` builds first, then starts `tsup --watch` beside
  // the API's compiler: a clean there wiped dist/ and the .d.ts files come last, so the
  // API sometimes compiled against no types (109 errors) and never retried. In watch
  // mode the files are overwritten in place instead.
  clean: !options.watch,
  sourcemap: true,
  target: "es2023",
}));
