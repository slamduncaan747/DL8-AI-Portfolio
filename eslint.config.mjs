import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // copied from Orbit's own repo by scripts/sync-orbit.mjs
    "public/orbit-app/**",
    "lib/orbit/worker.mjs",
    // copied from the coffee-bench repo by scripts/sync-barista.mjs
    "public/barista-app/**",
  ]),
]);

export default eslintConfig;
