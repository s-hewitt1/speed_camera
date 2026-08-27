import { defineConfig } from "astro/config";

// Static export (Cloudflare Pages / Vercel). No server runtime required.
export default defineConfig({
  output: "static",
  server: { host: true, port: 4321 },
});
