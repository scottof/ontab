import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "./",
  // Overridable for sandboxed environments where node_modules is read-only.
  cacheDir: process.env.VITE_CACHE_DIR ?? "node_modules/.vite",
  test: { environment: "node" },
} as Parameters<typeof defineConfig>[0]);
