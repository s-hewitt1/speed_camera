import { describe, expect, it } from "vitest";
import { PRODUCT, PUBLIC_SITE } from "./config.js";

describe("product + public site", () => {
  it("uses GitHub project Pages as the working public origin", () => {
    expect(PRODUCT.displayName).toBe("Speed Camera NZ");
    expect(PUBLIC_SITE.githubPagesHost).toBe("s-hewitt1.github.io");
    expect(PUBLIC_SITE.githubPagesBase).toBe("/speed_camera");
    expect(PUBLIC_SITE.origin).toBe("https://s-hewitt1.github.io/speed_camera");
    expect(PUBLIC_SITE.privacyUrl).toBe("https://s-hewitt1.github.io/speed_camera/privacy/");
    expect(PUBLIC_SITE.termsUrl).toBe("https://s-hewitt1.github.io/speed_camera/terms/");
    expect(PUBLIC_SITE.suggestedHost).toBe("speedcamera.nz");
    expect(PUBLIC_SITE.isPlaceholder).toBe(false);
  });
});
