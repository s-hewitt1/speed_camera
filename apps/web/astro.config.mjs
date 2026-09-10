import { defineConfig } from "astro/config";
import { PUBLIC_SITE } from "@speed-camera-nz/core";

// GitHub project Pages: https://s-hewitt1.github.io/speed_camera/
// (user/org Pages would be https://s-hewitt1.github.io/ with base "/".)
// Override with PUBLIC_SITE / PUBLIC_SITE_ORIGIN when attaching speedcamera.nz later.
const originRaw =
  process.env.PUBLIC_SITE ?? process.env.PUBLIC_SITE_ORIGIN ?? PUBLIC_SITE.origin;
const parsed = new URL(originRaw.endsWith("/") ? originRaw : `${originRaw}/`);

export default defineConfig({
  site: parsed.origin,
  base: parsed.pathname === "/" ? "/" : parsed.pathname.replace(/\/$/, ""),
  output: "static",
  trailingSlash: "always",
  server: { host: true, port: 4321 },
});
