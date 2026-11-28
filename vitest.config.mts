import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Only teaches the tests the "@/" import shortcut from tsconfig.json, so a test
// can load app/api/answer/route.ts. Nothing else is set here.
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
});
