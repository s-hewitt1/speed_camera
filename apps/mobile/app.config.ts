import type { ExpoConfig } from "expo/config";

// Product identity is a single find-and-replaceable constant (Plan A §0).
const DISPLAY_NAME = "Speed Camera NZ";
const SLUG = "speed-camera-nz";
const BUNDLE_ID = "nz.speedcamera.app";

// Filled in by `pnpm eas:init` (or set EAS_PROJECT_ID / EXPO_OWNER).
const EAS_PROJECT_ID = process.env.EAS_PROJECT_ID;
const EXPO_OWNER = process.env.EXPO_OWNER;

const config: ExpoConfig = {
  name: DISPLAY_NAME,
  slug: SLUG,
  version: "1.0.0",
  orientation: "portrait",
  scheme: SLUG,
  userInterfaceStyle: "automatic",
  newArchEnabled: true,
  icon: "./assets/icon.png",
  description:
    "Live average-speed coaching for New Zealand point-to-point camera zones, plus every fixed and red-light camera.",
  primaryColor: "#0b1020",
  ...(EXPO_OWNER ? { owner: EXPO_OWNER } : {}),
  runtimeVersion: { policy: "appVersion" },
  updates: EAS_PROJECT_ID
    ? { url: `https://u.expo.dev/${EAS_PROJECT_ID}`, fallbackToCacheTimeout: 0 }
    : { fallbackToCacheTimeout: 0 },
  ios: {
    bundleIdentifier: BUNDLE_ID,
    buildNumber: "1",
    // iPhone-only for v1: skips iPad screenshot set on App Store Connect.
    supportsTablet: false,
    config: {
      usesNonExemptEncryption: false,
    },
    infoPlist: {
      CFBundleDisplayName: DISPLAY_NAME,
      NSLocationWhenInUseUsageDescription:
        "Speed Camera NZ uses your location to calculate your speed, average-speed-zone compliance, and to alert you to nearby cameras.",
      ITSAppUsesNonExemptEncryption: false,
    },
    privacyManifests: {
      NSPrivacyTracking: false,
      NSPrivacyCollectedDataTypes: [
        {
          NSPrivacyCollectedDataType: "NSPrivacyCollectedDataTypePreciseLocation",
          NSPrivacyCollectedDataTypeLinked: false,
          NSPrivacyCollectedDataTypeTracking: false,
          NSPrivacyCollectedDataTypePurposes: [
            "NSPrivacyCollectedDataTypePurposeAppFunctionality",
          ],
        },
      ],
      NSPrivacyAccessedAPITypes: [
        {
          NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryUserDefaults",
          NSPrivacyAccessedAPITypeReasons: ["CA92.1"],
        },
      ],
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
    liveBackendEnabled: false,
    publicSiteOrigin: "https://s-hewitt1.github.io/speed_camera",
    ...(EAS_PROJECT_ID ? { eas: { projectId: EAS_PROJECT_ID } } : {}),
  },
};

export default config;
