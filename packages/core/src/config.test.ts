import { describe, expect, it } from "vitest";
import { PRODUCT, PUBLIC_SITE } from "./config.js";

describe("product + public site", () => {
  it("keeps a single display name and suggested host", () => {
    expect(PRODUCT.displayName).toBe("Speed Camera NZ");
    expect(PUBLIC_SITE.suggestedHost).toBe("speedcamera.nz");
    expect(PUBLIC_SITE.privacyUrl).toBe(`${PUBLIC_SITE.origin}/privacy`);
    expect(PUBLIC_SITE.isPlaceholder).toBe(true);
  });
});
