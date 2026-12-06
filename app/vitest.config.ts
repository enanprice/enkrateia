import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    env: {
      // Test-only key. Never use in a real environment.
      ANSWER_ENCRYPTION_KEY: "v1:" + Buffer.alloc(32, 7).toString("base64"),
    },
    testTimeout: 20000,
  },
});
