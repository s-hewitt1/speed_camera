import { describe, expect, it } from "vitest";
import { runCase } from "./harness.js";
import { TRACE_CASES } from "./traces.js";

describe("replay harness canned traces", () => {
  for (const tc of TRACE_CASES) {
    it(`passes: ${tc.name}`, () => {
      const outcome = runCase(tc);
      if (!outcome.passed) {
        throw new Error(
          `${tc.name} failed:\n  ${outcome.failures.join("\n  ")}`,
        );
      }
      expect(outcome.passed).toBe(true);
    });
  }
});
