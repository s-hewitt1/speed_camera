/**
 * Central, find-and-replaceable product identity + Phase-1 defaults.
 * The display name / code identifier live here per Plan A §0.
 */
export const PRODUCT = {
  displayName: "Speed Camera NZ",
  codeIdentifier: "speed-camera-nz",
  /** Individual sole developer is the accountable party until company transfer. */
  operatorLegalName: "Samuel Hewitt",
  region: "NZ",
  attribution: "Contains data sourced from NZTA under CC BY 4.0.",
} as const;

/**
 * Public website used for App Store privacy/support URLs and in-app legal links.
 *
 * REPLACE-ME after the site is live. Preferred custom host is `speedcamera.nz`
 * (not purchased by the agent). A free Cloudflare Pages `*.pages.dev` URL is
 * enough for App Store review — a paid domain is optional.
 */
export const PUBLIC_SITE = {
  suggestedHost: "speedcamera.nz",
  origin: "https://speedcamera.nz",
  privacyUrl: "https://speedcamera.nz/privacy",
  termsUrl: "https://speedcamera.nz/terms",
  supportUrl: "https://speedcamera.nz",
  privacyEmail: "privacy@speedcamera.nz",
  /** True until you host the Astro site and confirm the origin. */
  isPlaceholder: true,
} as const;

/**
 * Master flag for the live (Supabase) backend. Phase 1 ships static-only,
 * so this defaults to false and the app makes no live backend calls.
 */
export const LIVE_BACKEND_ENABLED = false;

/** User-selectable safety buffers (km/h under the limit). Default 3, never 0 silently. */
export const SAFETY_BUFFERS_KMH = [0, 3, 5, 8] as const;
export const DEFAULT_SAFETY_BUFFER_KMH = 3;

/** Alert trigger distance bounds (metres) — Plan A §5. */
export const ALERT_DISTANCE_MIN_M = 200;
export const ALERT_DISTANCE_MAX_M = 2000;
export const DEFAULT_ALERT_DISTANCE_M = 800;
