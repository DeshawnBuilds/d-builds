import { defineConfig } from "vite";

// Relative base so the production build runs from any folder or host path.
export default defineConfig({
  base: "./",
  build: { target: "es2020", chunkSizeWarningLimit: 2000 },
  server: { host: true, port: 5173 },
});
