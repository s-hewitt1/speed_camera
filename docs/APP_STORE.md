# App Store Connect metadata (Phase 1, iOS)

Paste these into App Store Connect, or push with `eas metadata:push` after
`pnpm eas:init` (uses `apps/mobile/store.config.json`). The privacy URL is
GitHub Pages. It goes live after the one-time Settings → Pages → GitHub Actions
click (`docs/SETUP.md`).

**Bundle ID:** `nz.speedcamera.app`  
**SKU:** `speed-camera-nz-ios`  
**Primary locale:** English (U.S.)  
**Category:** Navigation · secondary Travel  
**Price:** Free  
**Devices:** iPhone only (`supportsTablet: false` — no iPad screenshot set)

**Public site (working):** https://s-hewitt1.github.io/speed_camera/  
**Privacy (paste this):** https://s-hewitt1.github.io/speed_camera/privacy/  
**Terms:** https://s-hewitt1.github.io/speed_camera/terms/  
Later custom domain (optional): `speedcamera.nz`

## Listing copy

**Name** (≤30): Speed Camera NZ

**Subtitle** (≤30): Avg-speed coaching for NZ

**Promotional text** (≤170):
Know the exact average you can still hold through a point-to-point zone.

**Description:**
```
Speed Camera NZ is the average-speed-zone assistant for New Zealand drivers.

Point-to-point cameras measure your average speed, not your speedo. We do the
maths live and tell you the fastest average you can still hold for the rest of
the zone, with a user-set safety buffer and an honest warning when GPS
confidence is low.

Also included:
• Every fixed and red-light camera in NZ, with direction-filtered voice alerts
• An accurate GPS speedometer (car speedos over-read by 5–10%)
• EV chargers on a self-hosted, offline-capable map — no account required

A driver aid, not a guarantee. Always obey posted limits.

Contains data sourced from NZTA under CC BY 4.0.
```

**Keywords** (≤100 characters including commas):
`speed camera,average speed,NZ,point to point,red light,speedometer,EV charger`

**URLs** (GitHub project Pages — no custom domain required):
- Privacy: `https://s-hewitt1.github.io/speed_camera/privacy/`
- Support / marketing: `https://s-hewitt1.github.io/speed_camera/`
- Terms: `https://s-hewitt1.github.io/speed_camera/terms/`

**Copyright:** 2026 Samuel Hewitt

**Review notes:** No login. Tap Allow location & continue, then Driving / Map /
Log / Info. Location is on-device only. Crowd reporting is hidden in this build.

**Review contact:** Samuel Hewitt · samuel.hewitt0@gmail.com · phone REPLACE-ME
(`+64 …`) before you click Submit for Review.

## Privacy nutrition labels (App Privacy)

Answer in App Store Connect → App Privacy. Matches `PrivacyInfo.xcprivacy`.

| Data type | Collected? | Linked to identity? | Used for tracking? | Purpose |
| --- | --- | --- | --- | --- |
| Precise Location | Yes | No | No | App Functionality |
| Coarse Location | Yes (derived) | No | No | App Functionality |
| Product Interaction / Usage Data | No (telemetry off by default; do not declare unless you turn it on) | — | — | — |
| Diagnostics (Crash) | No in Phase 1 (Sentry unset) | — | — | — |
| Contact Info / Identifiers / Purchases | No | — | — | — |
| Microphone | No (Phase 2 voice-in only) | — | — | — |

Tracking: **No**. User Defaults API reason: **CA92.1**.  
Encryption: **Exempt** (`ITSAppUsesNonExemptEncryption = false`).

## Age rating (advisory)

All content questions: **None**. No unrestricted web access, no gambling.
Expected rating: **4+**.

## Screenshots checklist

Capture on a physical iPhone or Simulator **after** the first `pnpm eas:ios:dev`
install. Portrait only. Do not include the status-bar clock that shows a debug
build name if you can avoid it.

Required for iPhone-only (2026):

| Display | Devices | Size (px) | What to show |
| --- | --- | --- | --- |
| 6.9" / 6.7" | iPhone 16 Pro Max / 15 Pro Max | 1320×2868 or 1290×2796 | 1 Driving (speedo + LEGAL/EASE OFF) · 2 Map with markers · 3 Log trip · 4 Info settings |
| 6.5" (if ASC still asks) | iPhone 11 Pro Max class | 1284×2778 | Same four frames |

Optional: one frame of onboarding (“Allow location & continue”).

Until a device build exists, the Expo web preview (`pnpm mobile:web`) is the
composition reference — Apple will not accept browser chrome. File shots under
`apps/mobile/store/screenshots/` (gitignored binaries are fine; keep a README).

App Preview video: optional for v1.

## After the listing exists

```bash
pnpm eas:ios:prod     # store IPA
pnpm eas:submit       # upload to App Store Connect / TestFlight
# optional: cd apps/mobile && npx eas-cli@16 metadata:push
```
