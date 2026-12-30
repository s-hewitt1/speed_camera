// Expo SDK 52+ configures Metro for pnpm/npm monorepos automatically when the
// app uses `expo/metro-config`. Manual watchFolders / nodeModulesPaths overrides
// are no longer required (see https://docs.expo.dev/guides/monorepos/).
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

module.exports = config;
