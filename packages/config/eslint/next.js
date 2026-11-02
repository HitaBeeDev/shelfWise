import nextVitals from "eslint-config-next/core-web-vitals";
import { defineConfig } from "eslint/config";

import base from "./base.js";

/** Base + React, React Hooks, jsx-a11y and Next.js rules. */
export default defineConfig([...nextVitals, ...base]);
