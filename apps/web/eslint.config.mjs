import next from "@shelfwise/config/eslint/next";
import { defineConfig } from "eslint/config";

export default defineConfig([
  ...next,
  {
    // The live feed's socket client lives in one folder, so swapping the
    // mock emitter for the real gateway (Phase 17) touches only that folder.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/lib/use-order-feed/**", "src/mocks/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "socket.io-client",
              message:
                "Use useOrderFeed() from @/lib/use-order-feed/use-order-feed; it's the only socket client.",
            },
          ],
        },
      ],
    },
  },
]);
