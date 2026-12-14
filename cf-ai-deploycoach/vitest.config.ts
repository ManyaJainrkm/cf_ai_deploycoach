import { defineConfig } from "vitest/config";

// Separate from vite.config.ts so unit tests do not start the Workers build plugin.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"]
  }
});
