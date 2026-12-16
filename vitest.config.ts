import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  // Fixture and emulator tests must never load local app credentials.
  envDir: false,
  resolve: {
    alias: { "@": root },
  },
  test: {
    environment: "node",
    testTimeout: 20000,
    hookTimeout: 20000,
  },
});
