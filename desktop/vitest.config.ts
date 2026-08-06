import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@shared": fileURLToPath(new URL("./src/shared", import.meta.url)),
    },
  },
  test: {
    // Everything under test here is main-process logic — no DOM needed.
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
