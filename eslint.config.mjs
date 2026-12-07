import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/** Forbids importing the given folders of `src/`, by alias or relative path. */
const forbidImports = (folders, message) => {
  const regex = `^(@|\\.{1,2})/(.*/)?(${folders.join("|")})(/|$)`;
  return {
    "no-restricted-imports": ["error", { patterns: [{ regex, message }] }],
    // The rule above misses `import()`.
    "no-restricted-syntax": [
      "error",
      { selector: `ImportExpression[source.value=/${regex.replaceAll("/", "\\/")}/]`, message },
    ],
  };
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // The frontend reaches the backend only over HTTP (ADR-0004).
  {
    files: ["src/app/**", "src/frontend/**", "src/contract/**"],
    ignores: ["src/app/api/**"],
    rules: forbidImports(
      ["backend", "api", "seed"],
      "Frontend code gets its data from /api/v1. Share only src/contract.",
    ),
  },
  // Domains depend on each other in one direction, and the kernel on none.
  {
    files: ["src/backend/kernel/**"],
    rules: forbidImports(
      ["corpus", "recommendations", "assistant", "contact"],
      "The kernel never imports a domain.",
    ),
  },
  {
    files: ["src/backend/corpus/**"],
    rules: forbidImports(
      ["recommendations", "assistant", "contact"],
      "Corpus uses no other domain.",
    ),
  },
  {
    files: ["src/backend/recommendations/**"],
    rules: forbidImports(["assistant", "contact"], "Recommendations uses only Corpus."),
  },
  {
    files: ["src/backend/assistant/**"],
    rules: forbidImports(["contact"], "Assistant uses only Corpus and Recommendations."),
  },
  {
    files: ["src/backend/contact/**"],
    rules: forbidImports(
      ["corpus", "recommendations", "assistant"],
      "Contact uses no other domain.",
    ),
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // MapLibre's minified worker, copied on install.
    "public/maplibre-worker.mjs",
  ]),
]);

export default eslintConfig;
