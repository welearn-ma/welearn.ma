import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Tests unitaires du frontend (logique pure + rendu HTML via react-dom/server).
// Aucun navigateur : environnement node.
const root = fileURLToPath(new URL("./", import.meta.url));
const nextConfig = createRequire(import.meta.url)("./next.config.js") as { trailingSlash?: boolean };

export default defineConfig({
  resolve: {
    alias: [{ find: /^@\//, replacement: root }],
  },
  esbuild: { jsx: "automatic" },
  test: {
    environment: "node",
    include: ["**/__tests__/**/*.test.{ts,tsx}"],
    exclude: ["node_modules/**", ".next/**", "out/**"],
    // next/link lit ce reglage, injecte par `next build` depuis next.config.js
    // (trailingSlash: true, export statique) : meme comportement en test.
    env: nextConfig.trailingSlash ? { __NEXT_TRAILING_SLASH: "true" } : {},
  },
});
