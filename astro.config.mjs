// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

/**
 * Normalize a deploy base path so it always starts and ends with a slash.
 * `SITE_BASE=/new` -> `/new/`, `SITE_BASE=/` -> `/`.
 * @param {string | undefined} value
 */
function normalizeBase(value) {
  const trimmed = (value ?? "/").trim();
  if (!trimmed || trimmed === "/") return "/";
  return `/${trimmed.replace(/^\/+|\/+$/g, "")}/`;
}

export default defineConfig({
  site: "https://hesamkasaeian.ir",
  base: normalizeBase(process.env.SITE_BASE),
  vite: {
    plugins: [tailwindcss()],
  },
});
