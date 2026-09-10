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
 * Working default = GitHub project Pages (no custom domain, no extra host account):
 *   https://s-hewitt1.github.io/speed_camera/
 *
 * Later custom domain (optional): suggestedHost `speedcamera.nz`.
 * Do not confuse this product with unrelated third-party camera-map sites.
 */
export const PUBLIC_SITE = {
  suggestedHost: "speedcamera.nz",
  githubPagesHost: "s-hewitt1.github.io",
  githubPagesBase: "/speed_camera",
  origin: "https://s-hewitt1.github.io/speed_camera",
  privacyUrl: "https://s-hewitt1.github.io/speed_camera/privacy/",
  termsUrl: "https://s-hewitt1.github.io/speed_camera/terms/",
  supportUrl: "https://s-hewitt1.github.io/speed_camera/",
  privacyEmail: "samuel.hewitt0@gmail.com",
  /** Pages URL is real; the site is live after the one-time GitHub Pages setting. */
  isPlaceholder: false,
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
