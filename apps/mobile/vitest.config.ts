import { defineConfig } from "vitest/config";

// Only the headless view-model / logic is unit-tested here. The React Native UI
// requires a simulator/device and is validated via typecheck + manual testing.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
