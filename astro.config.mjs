// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://hesamkasaeian.ir",
  vite: {
    plugins: [tailwindcss()],
  },
});
