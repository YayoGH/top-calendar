import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const forbid = (message, group) => ({
  "no-restricted-imports": ["error", { patterns: [{ group, message }] }],
});
const FRAMEWORKS = ["next", "next/*", "react", "react-dom", "@supabase/*", "server-only", "@/shared/supabase", "@/shared/action", "@/shared/report", "@sentry/*"];
const OUTER = ["**/infrastructure/*", "**/ui/*", "**/actions"];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/modules/*/domain/**"],
    rules: forbid("El dominio no depende de frameworks ni de capas externas.", [...FRAMEWORKS, ...OUTER, "**/application/*"]),
  },
  {
    files: ["src/modules/*/application/**"],
    rules: forbid("Los casos de uso dependen del dominio y de puertos.", [...FRAMEWORKS, ...OUTER]),
  },
  {
    files: ["src/modules/*/ui/**"],
    rules: forbid("La UI usa actions.ts, no la base de datos.", ["@supabase/*", "@/shared/supabase", "**/supabase-*"]),
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;
