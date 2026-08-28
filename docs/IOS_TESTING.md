# Getting Speed Camera NZ onto an iOS device for testing

This is the Phase‑1 runbook to install the Expo app on a physical iPhone. EAS
builds iOS in the cloud, so **a Mac is optional**. Tasks are tagged **[YOU]**
(human‑only actions per Plan A §17) and **[GROK]** (the coding agent). Do the
tracks top‑to‑bottom; Track A is the fastest dev loop, Track B is for wider
testers via TestFlight.

## What's already prepared in the repo
- `apps/mobile/app.config.ts`: bundle id `nz.speedcamera.app`, icon/splash, location
  purpose strings, `expo-dev-client`, `runtimeVersion` policy, and an
  env‑driven `extra.eas.projectId` / `owner`.
- `apps/mobile/eas.json`: `development` (on‑device dev client), `simulator`,
  `preview` (ad‑hoc standalone), and `production` (TestFlight/App Store) profiles.
- App icons + splash under `apps/mobile/assets/` (regenerate with
  `uv run --with pillow python scripts/generate_icons.py`).
- `expo-dev-client` + `expo-splash-screen` installed and config validated
  (`npx expo config` resolves; `expo export` for web still works).

## Prerequisites (one‑time)
1. **[YOU]** Enrol in the **Apple Developer Program (Individual)** — US$99/yr, personal
   name is the seller. Approval can take a day. Have your Apple ID ready.
2. **[YOU]** Create a free **Expo account** at https://expo.dev.
3. **[YOU]** Have a physical **iPhone** and its Apple ID for installing test builds.

---

## Track A — Development build on your iPhone (recommended first)

4. **[GROK]** Ensure EAS CLI is available: `npm i -g eas-cli` (or use `npx eas-cli`).
5. **[YOU]** `eas login` (enter your Expo credentials).
6. **[GROK]** From `apps/mobile/`: run `eas init`. This creates the EAS project and
   prints a **projectId**. Persist it one of two ways:
   - preferred: set `EAS_PROJECT_ID` (and `EXPO_OWNER`) as EAS + shell env vars, **or**
   - hardcode `extra.eas.projectId` (and top‑level `owner`) in `app.config.ts`.
7. **[YOU]** Register your iPhone: `eas device:create` (from `apps/mobile/`), then on
   the phone open the link / scan the QR and install the provisioning profile.
8. **[YOU+GROK]** Build the dev client:
   `eas build --platform ios --profile development` (run from `apps/mobile/`).
   On first run EAS asks to set up Apple signing — **[YOU]** sign in to your Apple
   account (or provide an App Store Connect API key) so EAS can create the
   certificate + provisioning profile. Building is cloud‑side (~10–20 min).
9. **[YOU]** When the build finishes, open the build URL / QR on the iPhone and
   install the app (allow the developer profile under Settings → General → VPN &
   Device Management the first time).
10. **[GROK]** Start the JS bundler: from `apps/mobile/` run
    `npx expo start --dev-client`. **[YOU]** open the app on the phone to connect;
    you now have live reload for the Driving/Map/Log/Info screens.

---

## Track B — TestFlight (share with more testers)

Do steps 4–6 first, then:

11. **[GROK]** `eas build --platform ios --profile production` (from `apps/mobile/`).
12. **[YOU]** In **App Store Connect**, create the app record for bundle id
    `nz.speedcamera.app` and complete the required metadata (name, category,
    privacy — precise location / app functionality; see `docs/legal/` and
    `docs/SETUP.md`).
13. **[YOU+GROK]** Submit: `eas submit --platform ios --profile production`.
    **[YOU]** authorise with your Apple account or an App Store Connect API key.
14. **[YOU]** In App Store Connect → TestFlight, add internal/external testers and
    distribute the build.

---

## Credentials & boundaries
- Let **EAS manage signing** (recommended). The **[YOU]** parts are: Apple sign‑in
  during the credential wizard (or creating an App Store Connect API key and
  storing it as an EAS secret), device registration, and anything in App Store
  Connect. Never commit certificates or keys.
- Per Plan A §17, the agent must **not** create Apple/Expo accounts, accept legal
  agreements, generate real signing keys, or submit to the store — those are
  **[YOU]** actions.

## The single next step
Once the Apple Developer + Expo accounts exist (prereqs 1–2), the immediate
technical step is **step 6: `eas init`** to link the project, then **step 8:
`eas build --platform ios --profile development`** for your first on‑device build.
