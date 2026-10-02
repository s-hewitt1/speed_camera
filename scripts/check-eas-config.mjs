#!/usr/bin/env node
/**
 * Offline EAS / App Store config check. No Expo login, no Apple account.
 * Used in CI and `pnpm eas:check`.
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];

function fail(msg) {
  errors.push(msg);
}

function readJson(rel) {
  return JSON.parse(readFileSync(resolve(root, rel), "utf8"));
}

const eas = readJson("apps/mobile/eas.json");
const store = readJson("apps/mobile/store.config.json");

if (!eas.build?.development?.developmentClient) {
  fail("eas.json development profile must set developmentClient");
}
if (eas.build?.production?.distribution !== "store") {
  fail("eas.json production profile must be distribution=store");
}
if (!eas.submit?.production?.ios) {
  fail("eas.json missing submit.production.ios stub");
}
if (eas.submit.production.ios.bundleIdentifier !== "nz.speedcamera.app") {
  fail("eas.json submit bundleIdentifier must be nz.speedcamera.app");
}
if (eas.submit.production.ios.metadataPath !== "./store.config.json") {
  fail("eas.json submit.metadataPath must point at store.config.json");
}

const info = store.apple?.info?.["en-US"];
if (!info?.title || info.title.length > 30) fail("store.config title missing or >30 chars");
if (!info?.subtitle || info.subtitle.length > 30) fail("store.config subtitle missing or >30 chars");
if (!info?.privacyPolicyUrl) fail("store.config privacyPolicyUrl required");
if (!info.privacyPolicyUrl.startsWith("https://s-hewitt1.github.io/speed_camera/")) {
  fail("store.config privacyPolicyUrl must be the GitHub Pages privacy URL");
}
if (!info?.description || info.description.length < 10) fail("store.config description too short");

const keywordChars = (info.keywords ?? []).join(",");
if (keywordChars.length > 100) {
  fail(`App Store keywords must be ≤100 chars including commas (got ${keywordChars.length})`);
}

if (store.apple?.categories?.[0] !== "NAVIGATION") {
  fail("primary App Store category should be NAVIGATION");
}

const appConfigSrc = readFileSync(resolve(root, "apps/mobile/app.config.ts"), "utf8");
if (!appConfigSrc.includes('bundleIdentifier: BUNDLE_ID') || !appConfigSrc.includes("nz.speedcamera.app")) {
  fail("app.config.ts must set ios.bundleIdentifier nz.speedcamera.app");
}
if (!appConfigSrc.includes("supportsTablet: false")) {
  fail("app.config.ts should keep supportsTablet false for v1 (no iPad screenshots)");
}

if (errors.length) {
  console.error("EAS config check failed:\n- " + errors.join("\n- "));
  process.exit(1);
}
console.log("EAS config check passed (bundle id, profiles, submit stub, store metadata).");
