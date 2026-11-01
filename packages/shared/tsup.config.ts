import { defineConfig } from "tsup";

// Both formats so CommonJS and ESM consumers can import it without a bundler step.
export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  dts: true,
  clean: true,
  sourcemap: true,
  target: "es2023",
});
