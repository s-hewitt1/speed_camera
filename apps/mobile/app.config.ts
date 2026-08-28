import type { ExpoConfig } from "expo/config";

// Product identity is a single find-and-replaceable constant (Plan A §0).
const DISPLAY_NAME = "Speed Camera NZ";
const SLUG = "speed-camera-nz";
const BUNDLE_ID = "nz.speedcamera.app";

// Filled in by `eas init` (or set EAS_PROJECT_ID / EXPO_OWNER in the env / EAS
// secrets). Left undefined so the project still type-checks before linking.
const EAS_PROJECT_ID = process.env.EAS_PROJECT_ID;
const EXPO_OWNER = process.env.EXPO_OWNER;

const config: ExpoConfig = {
  name: DISPLAY_NAME,
  slug: SLUG,
  version: "0.1.0",
  orientation: "portrait",
  scheme: SLUG,
  userInterfaceStyle: "automatic",
  newArchEnabled: true,
  icon: "./assets/icon.png",
  ...(EXPO_OWNER ? { owner: EXPO_OWNER } : {}),
  // Ties OTA updates to the native app version (safe default; no-op until
  // expo-updates is configured via `eas update:configure`).
  runtimeVersion: { policy: "appVersion" },
  ios: {
    bundleIdentifier: BUNDLE_ID,
    supportsTablet: true,
    // Foreground-only in Phase 1 (Plan A §7). Purpose strings required by Apple.
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        "Speed Camera NZ uses your location to calculate your speed, average-speed-zone compliance, and to alert you to nearby cameras.",
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: BUNDLE_ID,
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-icon.png",
      backgroundColor: "#0b1020",
    },
    permissions: ["ACCESS_FINE_LOCATION", "ACCESS_COARSE_LOCATION"],
  },
  web: {
    bundler: "metro",
    favicon: "./assets/favicon.png",
  },
  plugins: [
    "expo-dev-client",
    [
      "expo-splash-screen",
      {
        image: "./assets/splash-icon.png",
        imageWidth: 220,
        resizeMode: "contain",
        backgroundColor: "#0b1020",
      },
    ],
    [
      "expo-location",
      {
        locationWhenInUsePermission:
          "Speed Camera NZ uses your location to coach average speed and alert to cameras.",
      },
    ],
  ],
  extra: {
    // Phase 1 ships static-only. No Supabase keys required to run.
    liveBackendEnabled: false,
    ...(EAS_PROJECT_ID ? { eas: { projectId: EAS_PROJECT_ID } } : {}),
  },
};

export default config;
