// First-run helper for `pnpm dev`: creates the local env files from their committed
// examples when they don't exist yet. Never overwrites a file you already have.
import { copyFileSync, existsSync } from "node:fs";

const files = [
  ["apps/api/.env.example", "apps/api/.env"],
  ["apps/web/.env.example", "apps/web/.env.local"],
];

for (const [example, target] of files) {
  if (existsSync(target)) continue;
  copyFileSync(example, target);
  console.log(`Created ${target} from ${example}. Edit it if your setup differs.`);
}
