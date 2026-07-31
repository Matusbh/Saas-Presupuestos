import { defineConfig } from "vitest/config"

export default defineConfig({
  resolve: {
    alias: {
      "@": new URL("./", import.meta.url).pathname.replace(/\/$/, ""),
    },
  },
  test: {
    environment: "jsdom",
    include: ["tests/**/*.test.ts"],
    globals: false,
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["lib/**/*.ts"],
      exclude: [
        "lib/db/**",
        "lib/auth.ts",
        "lib/session.ts",
        "lib/actions/**",
        "lib/numeracion.ts",
        "lib/utils.ts",
      ],
    },
  },
})
