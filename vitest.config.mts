import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Teaches the tests the "@/" import shortcut from tsconfig.json, so a test can
// load app/api/answer/route.ts, and switches the network off for every test file.
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  test: { setupFiles: ["./tests/setup-no-network.ts"] },
});
