#!/usr/bin/env node
/**
 * After `astro build`, assert GitHub project-Pages prefixes exist.
 * Expected public origin: https://s-hewitt1.github.io/speed_camera/
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = resolve(root, "apps/web/dist");
const errors = [];

function fail(msg) {
  errors.push(msg);
}

for (const rel of ["index.html", "privacy/index.html", "terms/index.html", ".nojekyll"]) {
  if (!existsSync(resolve(dist, rel))) fail(`missing ${rel} in apps/web/dist`);
}

const home = readFileSync(resolve(dist, "index.html"), "utf8");
const privacy = readFileSync(resolve(dist, "privacy/index.html"), "utf8");

if (!home.includes("/speed_camera/")) {
  fail("home HTML does not prefix assets/nav with /speed_camera/");
}
if (!privacy.includes("/speed_camera/privacy") && !privacy.includes('href="/speed_camera/privacy/"')) {
  fail("privacy page does not link under /speed_camera/");
}
if (!home.includes("Speed Camera NZ")) {
  fail("home page missing product name Speed Camera NZ");
}

if (errors.length) {
  console.error("GitHub Pages path check failed:\n- " + errors.join("\n- "));
  process.exit(1);
}
console.log("GitHub Pages path check passed (/speed_camera/ prefix, privacy + terms).");
