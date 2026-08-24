# Speed Camera NZ — End-to-End Build Specification (Plan A, for Opus 4.8)

> **Purpose.** A complete, self-contained engineering specification for an AI coding agent (Opus 4.8) to scaffold and build the **Speed Camera NZ** monorepo end to end. Build everything here. Where a human action is required (accounts, payments, signing keys, submitting to stores), **do not attempt it** — generate the referenced files and list the human step in `docs/SETUP.md`. Prefer open-source, well-maintained, future-proof libraries. Optimise for minimal ongoing maintenance, easy feature addition, and a swappable UI layer. Work under the loop-agent process defined in the preamble.

---

## 0. Product identity & positioning
- **Display name:** Speed Camera NZ. **Code identifier:** `speed-camera-nz`. Both in a single find-and-replaceable config constant (store/trademark being confirmed; may rebrand on international expansion).
- **One-line identity:** *The average-speed-zone assistant that tells you, live, exactly how to drive the rest of a point-to-point camera zone to stay legal — plus every fixed and red-light camera in NZ, with crowd-reported police/mobile cameras (from v1.1).*
- **Positioning:** the name is deliberately **descriptive** (App Store discoverability). The **differentiator is average-speed coaching** — the live "max average you can still hold" figure that Waze/Google Maps/CamWatch do not provide. Fixed/red-light camera alerts and EV-charger POIs are included baseline; crowd police/mobile cameras arrive in v1.1 (see §14).
- **Region:** New Zealand first; architect multi-region (see §12). International expansion would rebrand.
- **Operator:** individual sole developer (personal legal name is seller/accountable party), later company transfer intended. Keep operator/legal-entity name in config; do not hard-code an organisation.
- **Core promise (and honest limit):** help drivers *comply* and reduce ticket risk. A driver aid, **not** a guarantee. This framing must appear in UI, store copy, and disclaimer.
- **Launch shape:** **v1 = static-only** (`LIVE_BACKEND_ENABLED=false`): cameras + average-speed coaching + EV chargers, no live Supabase, near-zero OPEX. **v1.1 = flip the flag on** for crowd reporting/police/mobile — built now, gated (see §14.1a).

---

## 1. Technology stack (locked)

| Layer | Choice | Notes |
|---|---|---|
| Mobile app | **Expo + React Native + TypeScript** (SDK current stable) | New Architecture (Fabric). Managed workflow + config plugins + custom dev client. |
| Animations | **react-native-reanimated** + **react-native-skia** | Dynamic speedometer gauge (UI-thread, GPU-drawn). |
| Local DB (offline) | **expo-sqlite** | Offline-first store for assets, trips, queued reports. |
| Maps | **@maplibre/maplibre-react-native** + **self-hosted PMTiles (OSM via Planetiler)** | Offline packs via `OfflineManager`. Vector tiles. No paid tile key required (see §8). |
| Location | **expo-location** (+ TaskManager) behind an abstraction interface | MVP foreground-only. Background is phase 2, platform-asymmetric (§7). |
| Voice out | **expo-speech** | Voice alerts + confirmations. |
| Voice in | **@react-native-voice/voice** (tap-then-speak, v1.1) | Small fixed-vocabulary intent match. Wake-word deferred to Pro/phase 2. |
| Backend (live layer) | **Supabase** (Postgres + **PostGIS** + Auth + Realtime + Edge Functions) | No servers to patch. Built now, gated off for v1 (§14.1a). |
| Data pipeline | **Python 3.12 + uv** | NZTA ingest/validation + static artifact + PMTiles generation. Runs as **GitHub Actions cron**. |
| Shared logic | **TypeScript package** (`packages/core`) | Average-speed maths, asset types, alert logic — imported by app AND web. |
| Web (landing + legal) | **Astro** or **Next.js** (static export) | Landing + privacy + terms. Deploy Cloudflare Pages or Vercel (free). |
| Payments | **RevenueCat** (wraps App Store / Play IAP) | Pro tier. Never external payment links on iOS. |
| Crash/analytics | **Sentry** (privacy-configured) | Minimal, opt-in where required. |
| OTA updates | **EAS Update** | Push JS fixes without store re-review. |
| Licence | **MIT** (`LICENSE` file) | |

**No Python in the mobile app.** Python is backend/pipeline only.

---

## 2. Monorepo structure
```
speed-camera-nz/                     # single Git repo, MIT licensed
├── apps/
│   ├── mobile/                       # Expo + RN + TS app
│   └── web/                          # static landing + privacy/terms
├── packages/
│   └── core/                         # shared TS: types, avg-speed maths, alert logic
├── backend/
│   ├── supabase/
│   │   ├── migrations/               # SQL schema + PostGIS (live layer)
│   │   └── functions/                # edge functions (report submit, confidence calc, decay)
│   └── pipeline/                     # Python (uv): NZTA/Gazette/NSLR/EV-Roam ingest + PMTiles
├── docs/
│   ├── SETUP.md                      # human runbook cross-ref (see Plan B)
│   ├── ARCHITECTURE.md               # incl. "Static-only vs Live modes"
│   ├── DATA_SOURCES.md               # incl. PMTiles generation
│   ├── ASSUMPTIONS.md
│   ├── BUILD_LOG.md                  # loop-agent state log
│   └── legal/                        # draft privacy policy, terms, disclaimer, store copy
├── .github/workflows/                # data-pull cron, CI
├── LICENSE                           # MIT
└── README.md
```
Use a workspace tool (pnpm workspaces or Bun) so `packages/core` is shared cleanly.

---

## 3. Data model (PostGIS + mirrored SQLite)
Design **generic assets** so a speed camera, red-light camera, and EV charger are all typed assets. Key future-proofing decision. (Fuel stations are a defined type for the future but NOT shipped in MVP — no reliable free NZ source; revisit later.)

**Where each asset source lives (ties to §14.1):**
- **Static assets** (`source` = `nzta`/`gazette`/`nslr`/`ev_roam`) and `avg_speed_corridors` originate from the Python pipeline, publish as the **CDN artifact**, and mirror into the app's **local SQLite**. No Supabase needed.
- **Crowd/dynamic assets** (`source` = `crowd`: `mobile_camera`, `police`, `hazard`) and `reports`/`devices`/`reputation` live in **Supabase**, merged into the same local SQLite `assets` view at runtime **only when `LIVE_BACKEND_ENABLED=true`** (v1.1).
- The **same `assets` schema** is used in Postgres and SQLite so the app treats all assets uniformly; only origin differs.

### 3.1 `assets` (generic)
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| type | enum | `avg_speed_zone`, `spot_camera`, `red_light_camera`, `mobile_camera`, `police`, `hazard`, `ev_charger`, `fuel_station`(reserved, no MVP data) |
| geom | geography(Point,4326) | PostGIS; GIST index |
| heading_deg | float null | carriageway direction; null = both/omni |
| road_name | text null | |
| region | text | filtering + regional offline packs |
| speed_limit_kmh | int null | posted limit (from NSLR) |
| attributes | jsonb | e.g. `{connectors:[CCS,CHAdeMO,Type2],kW}` |
| source | enum | `nzta`, `gazette`, `nslr`, `ev_roam`, `crowd` |
| confidence | float | 0–1 (§6) |
| is_active | bool | soft-delete flag (never hard-delete) |
| first_seen, last_verified, expires_at | timestamptz | `expires_at` for decaying dynamic assets |
| created_by | uuid null | anon device id or user id |

### 3.2 `avg_speed_corridors` (the core feature)
Directional corridors with **multi-limit segments** (NZ law uses a *weighted average speed limit* when several limits apply).
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| nzta_ref | text | e.g. E000001 |
| entry_geom, exit_geom | geography(Point,4326) | **surveyed detection points** (Gazette, NZTM2000 → WGS84) |
| direction_label | text | e.g. "Warkworth → Matakana" |
| route_geom | geography(LineString,4326) | corridor centreline (map-matched) |
| segments | jsonb | ordered `[{length_m, speed_limit_kmh}]` — surveyed intermediate distances |
| total_length_m | float | authoritative surveyed distance |
| weighted_limit_kmh | float | precomputed s146B weighted limit |
| is_enforcing | bool | some sites installed but not yet live |

### 3.3 `reports` (crowd — v1.1)
| Column | Type | Notes |
|---|---|---|
| id, asset_id, device_id/user_id | | |
| report_type | enum | `create`, `confirm_present`, `confirm_gone`, `wrong_location` |
| geom_raw | geography(Point) | position at tap time (first guess) |
| geom_corrected | geography(Point) null | user-adjusted (higher weight) |
| heading_deg | float | |
| weight | float | reporter reputation weight |
| created_at | timestamptz | |

### 3.4 `devices` / `reputation` (v1.1)
| device_id | text | anon stable id | reputation | float | corroboration raises, contradiction lowers | user_id | uuid null | only if opted into sign-in |

### 3.5 `trips` (on-device by default — §11)
Local SQLite. Uploaded only if user opts in, then anonymised/aggregated. Fields: id, start/end time, polyline (local only), summary stats (distance, max speed, avg speed, zones encountered, cameras passed, compliance flag, potential-tickets-avoided count).

---

## 4. The average-speed engine (`packages/core`) — TIME-PRIMARY
The product's soul. Pure, unit-tested TS functions (no UI, no I/O) so they run in app, tests, and replay harness.

### 4.1 Principles
- **Time is the anchor** (use a **monotonic elapsed-time timer**, not wall-clock subtraction, to avoid NTP jumps).
- **Distance `d`** comes from GPS position **map-matched to the corridor route**, NOT integrated speed.
- **Instantaneous speed** is display-only, never used in the enforcement calc.

### 4.2 Core formulae
For a corridor with ordered segments `[{Lᵢ, vᵢ}]`:
- Minimum legal time: `t_min = Σ (Lᵢ / vᵢ)` (equals `L / v_lim` for single-limit)
- Total length: `L = Σ Lᵢ`
- Live current average: `v_avg = d / t`
- **Max average you can still hold:** `v_max_remaining = (L − d) / (t_min − t)`
- **Multi-limit corridors:** where the *remaining* distance spans differing limits, compute the remaining-time budget **per remaining segment** (`Σ remaining Lᵢ / vᵢ`), not with one limit, so `v_max_remaining` respects each segment's cap. Implement and unit-test this explicitly.

### 4.3 Status logic
- `(t_min − t) <= 0` → **"OVER — cannot recover"** (be honest).
- `v_max_remaining >= v_lim_current` → **"LEGAL"**, show posted limit as target.
- else → **"EASE OFF"**, show `v_max_remaining` as target to hold.

### 4.4 Safety buffer (user-selected + signal-adaptive)
- Baseline buffer: **0 / 3 / 5 / 8 km/h under limit** (default **3**, never 0; warn if user sets 0).
- Engine targets `v_lim − buffer` for all thresholds.
- **Signal adaptation:** read horizontal accuracy (m); map to Good/Fair/Poor; widen effective buffer when accuracy degrades; if too low for a reliable figure, **show a warning + a range, not a false-precise number.**

### 4.5 Zone entry/exit & "joined late"
- Timer starts on crossing surveyed **entry** point (geofence at Gazette coords), stops at **exit**.
- If tracking starts *after* entry (foreground MVP), it **cannot** compute a valid average → show **"Entered zone before tracking started — average unavailable."** Do not guess.

### 4.6 Honest residual
The app can't know the millimetre-exact crossing instant; endpoint GPS slop is the residual, absorbed by the buffer. Document in code + disclaimer.

---

## 5. Alert engine semantics (per asset type)
Declarative alert config keyed by type. **Voice-first** (expo-speech) with glanceable visual.

| Asset type | Approach alert | In-zone behaviour |
|---|---|---|
| `avg_speed_zone` | Voice + visual at user-set distance before entry: "Average speed zone ahead, limit X." | Live coaching (v_avg, v_max_remaining, status, current speed) to exit. |
| `spot_camera` | Approach, **direction-filtered**; announce limit + current speed. | Single pass; warn if speed > limit − buffer. |
| `red_light_camera` | Approach; announce presence. | Presence only. |
| `mobile_camera` / `police` (v1.1) | Approach if confidence above threshold; advisory phrasing. | Prompt confirm-still-present on pass. |
| `hazard` (v1.1) | Approach advisory. | Confirm/expire on pass. |
| `ev_charger` | No driving alert; map + filter only. | — |

- **Alert distance user-configurable (200 m–2 km)**, wider default at open-road speed (1 km ≈ 36 s at 100 km/h is too short); optionally scale trigger distance with speed.
- **Voice cadence:** on approach, on status change (LEGAL→EASE OFF→OVER), and a configurable interval inside long zones. Never spam.
- **Direction filtering** everywhere (heading vs travel bearing).

---

## 6. Crowd-sourcing & moderation (v1.1 — zero manual moderation)
Reputation-weighted confidence with time decay. No human moderator. Entirely behind `LIVE_BACKEND_ENABLED`.
- Every asset has **confidence 0–1**, not binary.
- **Creation:** first crowd report → `provisional`; confidence rises with weighted corroborating `confirm_present`; crosses threshold → `confirmed`.
- **Reputation weighting:** report weight = f(reputation); corroboration raises, contradiction lowers. Stops single bad actors spawning ghosts.
- **Time decay (dynamic only):** `mobile_camera`/`police`/`hazard` lose confidence over time (half-life ~30–60 min, tunable) and auto-expire via `expires_at`. Static assets do NOT decay.
- **Static "missing" reports:** `confirm_gone` lowers confidence, flags for next data-pull; never auto-hard-deletes.
- **Anti-abuse:** rate-limit per device; require device near reported point; ignore implausible reports.

### 6.1 Reporting UX (must beat CamWatch — two taps or voice, adjustable location)
- **Location first-guess automatic:** stamp report with GPS position + heading at tap time, snapped to nearest road. First guess only — never require a pin to file.
- **Two-tap path:** persistent large "Report" button → grid of big icons (Police / Mobile Camera / Hazard / Gone) → filed instantly. < 2 s, no keyboard.
- **Voice path (tap-then-speak):** tap opens mic; user says one of a fixed vocabulary ("police"/"camera"/"hazard"/"gone"); audible confirmation. Wake-word is Pro/phase 2.
- **Adjust-location step (optional, non-blocking) — the CamWatch differentiator:** after filing, offer "Fix location":
  - Show the user's **recent breadcrumb trail** (last ~30–60 s, short rolling buffer) as a polyline with the guessed point highlighted.
  - User **drags the point along their own trace** or taps an earlier breadcrumb; corrected point is **constrained to the actual travelled path** (snapped to road) so it can't land off-route.
  - Dismissible; report already filed on first guess. Store both `geom_raw` and `geom_corrected`; corrected is higher-weight.
- **Rolling breadcrumb buffer** is local, short-lived, not uploaded as a trace (§11).
- **Passive confirmation:** passing a provisional asset prompts once (audible + visual) "Still there?" → one tap or voice yes/no/gone. Multiple corrected positions are confidence-weighted-averaged so location self-refines.

---

## 7. Location & background behaviour (BE HONEST BY PLATFORM)
- **MVP:** foreground only. Efficient profile: low-frequency location between zones (Doppler speed accurate even at low fix rate), high-frequency inside a zone / near an asset. Use significant-change + geofence triggers to ramp up.
- **Phase 2 background — platform-asymmetric (state in code + docs):**
  - **Android:** can wake + run tasks after termination (WorkManager / foreground service).
  - **iOS:** **cannot** run arbitrary code after user-termination. Best = significant-location-change wake + region monitoring (~20 geofences max), OS-throttled. Do NOT promise parity.
- **iOS 20-geofence cap:** dynamically load the **nearest N** geofences as the user moves; never monitor all assets nationwide at once.
- Wrap all location access behind a `LocationProvider` interface so background drops in later without touching the engine.

---

## 8. Offline / online boundary, sync, and map tiles
**Works offline:** static assets (SQLite mirror), average-speed tracking + coaching, trip recording, map (downloaded regional vector packs), speedometer, alerts for known assets.

**Requires online:** initial + weekly asset sync; (v1.1) crowd submit/receive, live police/mobile layer.

**Sync design:**
- SQLite is runtime source of truth; sync layer reconciles.
- **Outbound (v1.1):** crowd reports created offline are **queued** and flushed on reconnect (original timestamp + captured position). With the flag off, the Report UI is not offered — nothing queues to a non-existent backend.
- **Inbound:** delta-sync assets (changed since last sync token); weekly full reconcile.
- **Conflict resolution:** server confidence model authoritative for crowd data; client only submits reports. Base data: server (NZTA) wins.

**Map vector tiles — DECIDED: self-hosted PMTiles from day 1.**
- Generate NZ vector tiles from **OpenStreetMap using Planetiler**, output a **PMTiles** file, publish via the same free CDN path as the static artifact (Cloudflare R2 / GitHub Releases). Provide a MapLibre **style JSON**.
- Read PMTiles directly; **no paid/hosted tile key required** — the app must build and run on the self-hosted PMTiles alone (zero recurring tile cost, true offline).
- Keep a **tile-provider abstraction** so a hosted provider (MapTiler/Protomaps) could be added later, but MVP must not depend on one.
- **Offline packs:** user downloads regions (e.g. "Auckland", "Desert Road") via MapLibre `OfflineManager`; keep pack sizes small.
- Document PMTiles generation in `docs/DATA_SOURCES.md` and wire it into the pipeline.

---

## 9. Data pipeline (Python + uv) — self-updating with integrity checks
Runs as **GitHub Actions cron** (weekly static; more frequent optional). Never overwrites live data directly.

**Sources (all CC-BY / open; attribute NZTA in-app):**
1. **NZTA `nzta_cameras` ArcGIS FeatureServer** — fixed/spot/red-light/avg-speed camera points, types, locations.
2. **NZ Gazette point-to-point "elements" notices** — authoritative surveyed detection-point coords (NZTM2000), surveyed distance, per-segment limits, weighted limit, direction pairs. **Authoritative source for `avg_speed_corridors`.**
3. **National Speed Limit Register (NSLR) API** — posted limits (daily). Attach `speed_limit_kmh`.
4. **NZTA EV Roam API** — EV charger POIs.
5. **OpenStreetMap (via Planetiler)** — NZ basemap → PMTiles (§8).
- *(Fuel stations: no reliable free NZ source — OUT of MVP. Type reserved for later.)*

**Pipeline steps (defensive ETL):**
1. Fetch each source into a **staging table**.
2. **Validate:** schema, NZ coordinate bounds, type in allowed enum, non-null geometry, NZTM2000→WGS84 transform sanity.
3. **Map-match** camera points to road centreline → infer `heading_deg`; pair avg-speed endpoints; build `route_geom`. (Gazette gives exact endpoints — well-constrained.)
4. **Diff vs last good snapshot.** If > **5%** of assets would disappear or move beyond a threshold → **HALT + flag** (guards corrupted/truncated upstream pull).
5. **Soft-delete only:** missing upstream → `is_active=false`, never hard-deleted. Crowd `confirm_gone`/`confirm_present` feed the same reconciliation.
6. Keep **every snapshot** for rollback.
7. Write a run report (counts, diffs, halts) to logs.
8. **Export** the versioned static SQLite/JSON artifact **and** the PMTiles basemap to the free CDN.

Provide a **"golden corridor" fixture** using real Matakana figures (entry/exit NZTM coords, **4889 m**, **80 km/h**) as a known-answer test.

---

## 10. Map-matching module (#1 technical risk — first-class)
- **HMM-based online map-matcher** (emission = GPS-to-candidate-road distance weighted by reported accuracy; transition = route plausibility). Naive nearest-road snapping NOT acceptable for zone/parallel-road cases.
- Constrain with known corridor geometry inside a zone (surveyed endpoints) — makes in-zone matching far easier than open urban.
- Handle **parallel/multi-level roads** explicitly; degrade gracefully + lower confidence when ambiguous.
- **Tunnel/dropout:** keep timing (clock unaffected), **interpolate position along the known corridor route**, flag reduced confidence; never freeze or emit a false-precise average.
- Expose accuracy/confidence to the engine so §4.4 can adapt the buffer.

---

## 11. Privacy-by-design (NZ Privacy Act 2020 — compliance)
Accountable party is the individual sole developer (personal name in config) until company transfer.
- **On-device-first:** trip traces local SQLite by default; **not uploaded** unless user opts in.
- **Anonymised telemetry** (built, default OFF): if enabled, upload only aggregated/anonymised data (strip device id, coarsen). Never resell raw traces.
- **Anonymous by default:** stable device id for reputation; **optional sign-in** only for Pro/sync.
- **Consent flow** on first run: clear purpose strings (IPP 1/3), granular permissions, easy opt-out.
- **Retention limits** (IPP 9); user can delete their data (IPP 6/7).
- **IPP 3A (in force 1 May 2026):** crowd reports = indirect collection; include appropriate notification.
- **Breach readiness:** log access; document notification path (Privacy Commissioner + affected users).
- **Privacy policy + terms** hosted on the web app, linked in-app; drafts in `docs/legal/`.
- **Store data-safety / privacy-nutrition** content generated for the human to enter (precise + [phase 2] background location; microphone).

---

## 12. Multi-region future-proofing
- **Units:** internal SI (m, s, km/h); display converts (mph/km/h) via locale/user setting.
- **Jurisdiction as config/data:** per-region config controls units, legality flags (radar detection legal NZ, **banned Australia**), enforcement-tolerance assumptions, data sources, asset types available.
- **Map + data-source abstractions:** MapLibre + OSM global; each region plugs its own ingest adapter (NZTA first).
- **i18n scaffolding** even if English-only at launch.
- Name "Speed Camera NZ" is NZ-specific; expansion rebrands, but the codebase stays region-agnostic under config.

---

## 13. Screens — four-tab layout (clean, professional UI, NOT placeholder)
Ship a deliberate, polished UI. Bottom tabs: **Driving · Map · Log · Info**. Onboarding is a first-run flow.

### 13.1 Driving page (default / opens here)
- Large **dynamic speedometer** (Skia) = current GPS speed.
- Posted speed limit (prominent).
- **In an avg-speed zone:** three key figures — **current speed**, **average speed since entering**, **average you must not exceed to avoid a ticket** (`v_max_remaining`) — plus status (LEGAL / EASE OFF / OVER) and distance/time remaining.
- **Distance to assets within the user-set alert range** (default wider than 1 km at open-road speed; direction-filtered).
- **Signal quality indicator** (Good/Fair/Poor).
- **Inline prompts** to add a nearby asset (Report) and review provisional assets — *visible only when `LIVE_BACKEND_ENABLED=true` (v1.1)*; hidden/"coming soon" in v1.
- Persistent **Report** button (§6.1), gated by the same flag.
- **MVP excludes routing/prediction** — deferred.

### 13.2 Map page
- MapLibre map (self-hosted PMTiles) of assets nationwide.
- **Multi-select filter** by asset type (+ EV connector, e.g. CCS/CHAdeMO/Type2).
- **Offline-pack download manager** (regional vector tiles).
- Tap an asset for detail / (v1.1) confirm / report wrong-location.

### 13.3 Log page
- Past **trips** (local by default).
- Per trip: **cameras passed**, zones driven, compliance summary, **potential tickets avoided** (keep "potential").
- Aggregate stats over time (engagement hook).

### 13.4 Info page
- **Settings:** buffer, alert distance (200 m–2 km), voice on/off + cadence, units, direction-filter, offline downloads.
- **Account:** optional sign-in, Pro/paywall, tip jar.
- **Help/guidance:** how average-speed coaching works, permissions rationale, disclaimer, NZTA CC-BY attribution.
- **Privacy controls:** consent management, data deletion, telemetry opt-in.

Design: clean, high-contrast, glanceable, large touch targets, 2xl rounded corners, soft shadows, dark-mode friendly. Voice-first so the screen is rarely read while moving.

---

## 14. Backend, OPEX & monetisation

### 14.1 OPEX-minimising architecture
- **Static layer (cameras, corridors, EV POIs, PMTiles):** published by the Python pipeline as versioned artifacts to a **free CDN** (Cloudflare R2 / GitHub Releases); app downloads + mirrors locally. **No live database required** — the bulk of the app's value.
- **Live layer (crowd police/mobile, confirmations, optional accounts):** the only part needing a writable spatial realtime backend → **Supabase**. Small DB (crowd only).
- **Consequence:** **v1 launches static-only at near-zero recurring cost** (Apple fee + domain); switch on Supabase for **v1.1** when crowd features go live.

### 14.1a Build-but-don't-connect (deferred Supabase activation) — REQUIRED
Build the **entire** Supabase/live-layer infrastructure, but the app must run **fully without any live backend connection** until activated.
- **Generate everything now:** all migrations (PostGIS schema, crowd `assets`, `reports`, `devices`/`reputation`), edge functions (report submit, confidence calc, decay), typed Supabase client, sync/queue layer. Code must exist and be complete.
- **Gate all live-backend calls behind a single flag** — `LIVE_BACKEND_ENABLED` (env/config, **default `false`**). When false:
  - App is **static-only**: assets from CDN artifact + local SQLite; Driving/Map/Log fully work; engine, alerts, speedometer, trip log function with **no Supabase dependency**.
  - Crowd features (reporting, confirmations, live layer) are **hidden/"coming soon"**; app makes **no Supabase calls**; **no error if Supabase keys are absent**.
  - The Report UI is gated by the same flag; nothing silently queues to a non-existent backend.
- **Flipping to `true`** (after the operator creates the project, runs migrations, sets keys) lights up crowd/live features **with no code changes** — config only.
- **Do NOT** create the Supabase project, run migrations against a live instance, or embed real keys. Provide migrations + a `supabase start` local-dev path; list activation as a deferred human step in `docs/SETUP.md`.
- Document in `docs/ARCHITECTURE.md` ("Static-only vs Live modes") and `docs/SETUP.md` ("Turning on the live backend later").

### 14.2 Monetisation (build plumbing; switch on selectively)
- **Free core:** average-speed coaching, static camera alerts, map, speedometer, basic trip log.
- **Pro (RevenueCat + store IAP):** background/hands-free detection (Android-full/iOS-limited), wake-word reporting, unlimited trip history, custom alert profiles, CarPlay/Android Auto (phase 2), offline packs beyond a limit.
- **Tip jar** ("buy me a coffee").
- **B2B / fleet edition** (phase 2): consented driver telemetry — the legitimate data-value path.
- **Anonymised aggregate insights** (phase 3, default OFF): aggregated only, never raw traces.
- **Affiliate:** dashcams, EV/car accessories.
Implement entitlement/paywall layer + anonymised-telemetry pipeline now (off) so none require re-architecture.

---

## 15. Testing & the GPS-trace replay harness (critical)
- Ingests recorded/synthetic drives (GeoJSON/NMEA with timestamps + accuracy), feeds them through tracking + map-matching + alert + average-speed engines **headlessly**, asserts correct outputs.
- Canned traces: **Matakana golden corridor** (known answer), **multi-limit corridor**, **tunnel dropout**, **parallel-road ambiguity**, **joined-late**, **poor-signal**.
- Unit-test all `packages/core` maths (§4) with known values.
- Integration tests for the pipeline (validation halts, soft-delete, snapshot rollback).
- E2E smoke test of each of the four tabs.
- CI via GitHub Actions. These tests are the **evidence** the loop-agent scores against (preamble §C).

---

## 16. Config, build & deployment files to generate
- `app.config.ts` (Expo) with permissions + purpose strings (location when-in-use; microphone for v1.1).
- `PrivacyInfo.xcprivacy` (required-reason API declarations, incl. UserDefaults CA92.1).
- `eas.json` (build + submit profiles; dev/preview/production).
- EAS Update config.
- Supabase migrations + **dev-only crowd-layer seed fixtures** (static assets are nationwide from pipeline/CDN, NOT seeded into Supabase; "Auckland-first" is a marketing tactic in Plan B, not a data step). All gated by `LIVE_BACKEND_ENABLED`.
- GitHub Actions: data-pull cron (+ static artifact + PMTiles publish to CDN), CI, EAS build triggers.
- RevenueCat + Sentry config stubs (keys as env vars).
- `.env.example` listing every secret the human must provide.
- `docs/SETUP.md` — ordered human steps, cross-ref Plan B, with exact `eas build` / `eas submit` commands and where to paste keys.
- Draft **privacy policy**, **terms**, **disclaimer**, **store-listing copy** (average-speed-first) in `docs/legal/` (individual developer's name from config, not a company).
- Visible **NZTA CC-BY attribution** component in app and web.
- `docs/BUILD_LOG.md` (loop-agent state log).

---

## 17. Explicit "DO NOT / leave to human" boundary
Do **not** attempt (generate instructions instead): creating Apple/Google/Supabase/Expo/RevenueCat/Sentry accounts; entering payment; generating/storing real signing keys/certs; accepting legal agreements; submitting to stores; running Google's 12-tester test; buying a domain; hosting the privacy policy. List each in `docs/SETUP.md`. (No company/D-U-N-S steps — operator enrols as an individual.)

---

## 18. Build order (suggested)
1. Monorepo scaffold + `packages/core` types & average-speed maths + unit tests.
2. Replay harness + golden-corridor test (so everything after is verifiable).
3. Python pipeline (NZTA + Gazette + NSLR + EV Roam) with defensive ETL + integrity checks + static-artifact export **+ PMTiles generation**.
4. Supabase schema/migrations (PostGIS) + dev-only crowd fixtures (gated by `LIVE_BACKEND_ENABLED`, default false — §14.1a).
5. Map-matching module + tests.
6. Mobile app: location abstraction, tracking engine wiring, **Driving** tab + speedometer.
7. Alert engine + voice out. (Voice-in tap-then-speak with the crowd features in step 9.)
8. **Map** tab (MapLibre + PMTiles + offline packs + filters), **Log** tab, **Info** tab, onboarding.
9. Crowd reporting (two-tap + voice + adjustable location) + confidence/reputation + sync/offline queue — **built but gated off** for v1 (lights up in v1.1).
10. Monetisation plumbing (RevenueCat, entitlements, tip jar) — off by default.
11. Privacy flows, consent, attribution, legal drafts.
12. Web landing + privacy/terms.
13. Build config, EAS, CI, OTA, `SETUP.md`, store-listing drafts.

Deliver a **buildable, runnable repo** where the only remaining work is the §17 human steps. Operate under the loop-agent process; keep `docs/BUILD_LOG.md` current; finish with `LOOP COMPLETED` only when all success criteria score ≥ 8 with cited evidence.
