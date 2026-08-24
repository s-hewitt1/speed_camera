# Speed Camera NZ — End-to-End Build Specification (Plan A, for Cursor Grok 4.6)

> **Purpose.** A complete engineering specification for a Cursor Grok 4.6 coding agent to scaffold and build **Speed Camera NZ**. Work under the loop-agent process in the preamble.
>
> **Phasing (locked):**
> - **Phase 1 (this loop):** shippable **static-only v1**, **iOS-first**. Cameras + average-speed coaching + EV chargers + PMTiles map; `LIVE_BACKEND_ENABLED=false`; near-zero OPEX.
> - **Phase 2 (later AI pass — do not complete in this loop):** crowd reporting / live Supabase, RevenueCat Pro live, Android + Play closed test, background location, CarPlay.
>
> Where a human action is required (accounts, payments, signing keys, submitting to stores), **do not attempt it** — generate the referenced files and list the human step in `docs/SETUP.md`. Prefer open-source, well-maintained, future-proof libraries.

---

## Phase summary

| | Phase 1 (build now) | Phase 2 (out of this loop) |
|---|---|---|
| Value | Avg-speed coaching, static cameras, EV POIs, map, trip log | Crowd police/mobile, confirmations, live sync |
| Backend | Static CDN artifact + local SQLite; Supabase **schema generated**, app **disconnected** | Flip `LIVE_BACKEND_ENABLED=true` after human creates project |
| Platform | **iOS** (TestFlight / App Store path in `SETUP.md`) | Android + Play 12-tester / 14-day rule |
| Monetisation | Free core; RevenueCat stubs/off | Pro paywall live, tip jar |
| Voice | Voice **out** (alerts) | Voice **in** (tap-then-speak reporting) |

---

## 0. Product identity & positioning
- **Display name:** Speed Camera NZ. **Code identifier:** `speed-camera-nz`. Both in a single find-and-replaceable config constant (store/trademark being confirmed; may rebrand on international expansion).
- **One-line identity:** *The average-speed-zone assistant that tells you, live, exactly how to drive the rest of a point-to-point camera zone to stay legal — plus every fixed and red-light camera in NZ, with crowd-reported police/mobile cameras (from v1.1 / Phase 2).*
- **Positioning:** the name is deliberately **descriptive** (App Store discoverability). The **differentiator is average-speed coaching** — the live "max average you can still hold" figure that Waze/Google Maps/CamWatch do not provide. Fixed/red-light camera alerts and EV-charger POIs are included baseline; crowd police/mobile cameras arrive in Phase 2.
- **Region:** New Zealand first; architect multi-region (see §12). International expansion would rebrand.
- **Operator:** individual sole developer (personal legal name is seller/accountable party), later company transfer intended. Keep operator/legal-entity name in config; do not hard-code an organisation.
- **Core promise (and honest limit):** help drivers *comply* and reduce ticket risk. A driver aid, **not** a guarantee. This framing must appear in UI, store copy, and disclaimer.
- **Launch shape:** **v1 = static-only** (`LIVE_BACKEND_ENABLED=false`). **v1.1 = Phase 2 flag flip** for crowd reporting/police/mobile.

---

## 1. Technology stack (locked)

| Layer | Choice | Notes |
|---|---|---|
| Mobile app | **Expo + React Native + TypeScript** (SDK current stable) | New Architecture (Fabric). Managed workflow + config plugins + custom dev client. Phase 1 target: **iOS**. |
| Animations | **react-native-reanimated** + **react-native-skia** | Dynamic speedometer gauge (UI-thread, GPU-drawn). |
| Local DB (offline) | **expo-sqlite** | Offline-first store for assets, trips, (Phase 2) queued reports. |
| Maps | **@maplibre/maplibre-react-native** + **self-hosted PMTiles (OSM via Planetiler)** | Offline packs via `OfflineManager`. Vector tiles. No paid tile key required (see §8). |
| Location | **expo-location** (+ TaskManager) behind an abstraction interface | MVP foreground-only. Background is Phase 2, platform-asymmetric (§7). |
| Voice out | **expo-speech** | Voice alerts + confirmations. **Phase 1.** |
| Voice in | **@react-native-voice/voice** (tap-then-speak) | **Phase 2** with crowd reporting. Wake-word deferred further. |
| Backend (live layer) | **Supabase** (Postgres + **PostGIS** + Auth + Realtime + Edge Functions) | Phase 1: generate migrations + stubs. Phase 2: human activates; app connects. |
| Data pipeline | **Python 3.12 + uv** | NZTA ingest/validation + static artifact + PMTiles. Runs as **GitHub Actions cron**. |
| Shared logic | **TypeScript package** (`packages/core`) | Average-speed maths, asset types, alert logic — imported by app AND web. |
| Web (landing + legal) | **Astro** or **Next.js** (static export) | Landing + privacy + terms. Deploy Cloudflare Pages or Vercel (free). |
| Payments | **RevenueCat** (wraps App Store / Play IAP) | Phase 1: stubs/off. Phase 2: Pro tier live. Never external payment links on iOS. |
| Crash/analytics | **Sentry** (privacy-configured) | Minimal, opt-in where required. Stubs OK in Phase 1. |
| OTA updates | **EAS Update** | Push JS fixes without store re-review; also how v1→v1.1 flag flip ships. |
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
│   │   ├── migrations/               # SQL schema + PostGIS (live layer; unused in Phase 1 app)
│   │   └── functions/                # edge functions (Phase 2: report submit, confidence, decay)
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
- **Static assets** (`source` = `nzta`/`gazette`/`nslr`/`ev_roam`) and `avg_speed_corridors` originate from the Python pipeline, publish as the **CDN artifact**, and mirror into the app's **local SQLite**. No Supabase needed for Phase 1.
- **Crowd/dynamic assets** (`source` = `crowd`: `mobile_camera`, `police`, `hazard`) and `reports`/`devices`/`reputation` live in **Supabase**, merged into the same local SQLite `assets` view at runtime **only when `LIVE_BACKEND_ENABLED=true`** (Phase 2 / v1.1).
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

### 3.3 `reports` (crowd — Phase 2)
| Column | Type | Notes |
|---|---|---|
| id, asset_id, device_id/user_id | | |
| report_type | enum | `create`, `confirm_present`, `confirm_gone`, `wrong_location` |
| geom_raw | geography(Point) | position at tap time (first guess) |
| geom_corrected | geography(Point) null | user-adjusted (higher weight) |
| heading_deg | float | |
| weight | float | reporter reputation weight |
| created_at | timestamptz | |

### 3.4 `devices` / `reputation` (Phase 2)
| device_id | text | anon stable id | reputation | float | corroboration raises, contradiction lowers | user_id | uuid null | only if opted into sign-in |

### 3.5 `trips` (on-device by default — §11)
Local SQLite. Uploaded only if user opts in, then anonymised/aggregated. Fields: id, start/end time, polyline (local only), summary stats (distance, max speed, avg speed, zones encountered, cameras passed, compliance flag, potential-tickets-avoided count).

---

## 4. The average-speed engine (`packages/core`) — TIME-PRIMARY
The product's soul. Pure, unit-tested TS functions (no UI, no I/O) so they run in app, tests, and replay harness. **Required in Phase 1.**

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
Declarative alert config keyed by type. **Voice-first** (expo-speech) with glanceable visual. Static types required in Phase 1; crowd types wired but gated until Phase 2.

| Asset type | Approach alert | In-zone behaviour | Phase |
|---|---|---|---|
| `avg_speed_zone` | Voice + visual at user-set distance before entry: "Average speed zone ahead, limit X." | Live coaching (v_avg, v_max_remaining, status, current speed) to exit. | 1 |
| `spot_camera` | Approach, **direction-filtered**; announce limit + current speed. | Single pass; warn if speed > limit − buffer. | 1 |
| `red_light_camera` | Approach; announce presence. | Presence only. | 1 |
| `mobile_camera` / `police` | Approach if confidence above threshold; advisory phrasing. | Prompt confirm-still-present on pass. | 2 |
| `hazard` | Approach advisory. | Confirm/expire on pass. | 2 |
| `ev_charger` | No driving alert; map + filter only. | — | 1 |

- **Alert distance user-configurable (200 m–2 km)**, wider default at open-road speed (1 km ≈ 36 s at 100 km/h is too short); optionally scale trigger distance with speed.
- **Voice cadence:** on approach, on status change (LEGAL→EASE OFF→OVER), and a configurable interval inside long zones. Never spam.
- **Direction filtering** everywhere (heading vs travel bearing).

---

## 6. Crowd-sourcing & moderation (Phase 2 — zero manual moderation)
Reputation-weighted confidence with time decay. No human moderator. Entirely behind `LIVE_BACKEND_ENABLED`.

**Phase 1 requirement:** keep schema, types, and UI stubs such that Phase 2 can light up without re-architecture. Hide Report UI / show "coming soon" when the flag is false. Do **not** implement full two-tap + voice + breadcrumb adjust UX as a Phase-1 success criterion.

### 6.1 Reporting UX (Phase 2 — must beat CamWatch)
- **Location first-guess automatic:** stamp report with GPS position + heading at tap time, snapped to nearest road.
- **Two-tap path:** persistent large "Report" button → grid of big icons (Police / Mobile Camera / Hazard / Gone) → filed instantly.
- **Voice path (tap-then-speak):** fixed vocabulary; audible confirmation. Wake-word is later Pro.
- **Adjust-location step (optional, non-blocking):** after filing, offer "Fix location" along recent breadcrumb trail; store `geom_raw` and `geom_corrected`.
- **Rolling breadcrumb buffer** is local, short-lived, not uploaded as a trace (§11).
- **Passive confirmation:** passing a provisional asset prompts once "Still there?"
- **Anti-abuse:** rate-limit per device; require device near reported point; time decay on dynamic assets; reputation weighting.

---

## 7. Location & background behaviour (BE HONEST BY PLATFORM)
- **Phase 1 / MVP:** foreground only. Efficient profile: low-frequency location between zones, high-frequency inside a zone / near an asset. Use significant-change + geofence triggers to ramp up.
- **Phase 2 background — platform-asymmetric (state in code + docs):**
  - **Android:** can wake + run tasks after termination (WorkManager / foreground service).
  - **iOS:** **cannot** run arbitrary code after user-termination. Best = significant-location-change wake + region monitoring (~20 geofences max), OS-throttled. Do NOT promise parity.
- **iOS 20-geofence cap:** dynamically load the **nearest N** geofences as the user moves; never monitor all assets nationwide at once.
- Wrap all location access behind a `LocationProvider` interface so background drops in later without touching the engine.

---

## 8. Offline / online boundary, sync, and map tiles
**Works offline:** static assets (SQLite mirror), average-speed tracking + coaching, trip recording, map (downloaded regional vector packs), speedometer, alerts for known assets.

**Requires online:** initial + weekly asset sync; (Phase 2) crowd submit/receive, live police/mobile layer.

**Sync design:**
- SQLite is runtime source of truth; sync layer reconciles.
- **Outbound (Phase 2):** crowd reports created offline are **queued** and flushed on reconnect. With the flag off, the Report UI is not offered — nothing queues to a non-existent backend.
- **Inbound:** delta-sync assets (changed since last sync token); weekly full reconcile.
- **Conflict resolution:** server confidence model authoritative for crowd data; client only submits reports. Base data: server (NZTA) wins.

**Map vector tiles — DECIDED: self-hosted PMTiles from day 1 (Phase 1).**
- Generate NZ vector tiles from **OpenStreetMap using Planetiler**, output a **PMTiles** file, publish via the same free CDN path as the static artifact (Cloudflare R2 / GitHub Releases). Provide a MapLibre **style JSON**.
- Read PMTiles directly; **no paid/hosted tile key required** — the app must build and run on the self-hosted PMTiles alone (zero recurring tile cost, true offline).
- Keep a **tile-provider abstraction** so a hosted provider (MapTiler/Protomaps) could be added later, but MVP must not depend on one.
- **Offline packs:** user downloads regions (e.g. "Auckland", "Desert Road") via MapLibre `OfflineManager`; keep pack sizes small.
- Document PMTiles generation in `docs/DATA_SOURCES.md` and wire it into the pipeline.

---

## 9. Data pipeline (Python + uv) — self-updating with integrity checks
**Phase 1 required.** Runs as **GitHub Actions cron** (weekly static; more frequent optional). Never overwrites live data directly.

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
5. **Soft-delete only:** missing upstream → `is_active=false`, never hard-deleted.
6. Keep **every snapshot** for rollback.
7. Write a run report (counts, diffs, halts) to logs.
8. **Export** the versioned static SQLite/JSON artifact **and** the PMTiles basemap to the free CDN.

Provide a **"golden corridor" fixture** using real Matakana figures (entry/exit NZTM coords, **4889 m**, **80 km/h**) as a known-answer test.

---

## 10. Map-matching module (#1 technical risk — first-class)
**Phase 1 required** (avg-speed distance depends on it).
- **HMM-based online map-matcher** (emission = GPS-to-candidate-road distance weighted by reported accuracy; transition = route plausibility). Naive nearest-road snapping NOT acceptable for zone/parallel-road cases.
- Constrain with known corridor geometry inside a zone (surveyed endpoints) — makes in-zone matching far easier than open urban.
- Handle **parallel/multi-level roads** explicitly; degrade gracefully + lower confidence when ambiguous.
- **Tunnel/dropout:** keep timing (clock unaffected), **interpolate position along the known corridor route**, flag reduced confidence; never freeze or emit a false-precise average.
- Expose accuracy/confidence to the engine so §4.4 can adapt the buffer.

---

## 11. Privacy-by-design (NZ Privacy Act 2020 — compliance)
Accountable party is the individual sole developer (personal name in config) until company transfer. **Phase 1 required** (consent, drafts, attribution).
- **On-device-first:** trip traces local SQLite by default; **not uploaded** unless user opts in.
- **Anonymised telemetry** (built, default OFF): if enabled, upload only aggregated/anonymised data. Never resell raw traces.
- **Anonymous by default:** stable device id; **optional sign-in** only for Pro/sync (Phase 2).
- **Consent flow** on first run: clear purpose strings (IPP 1/3), granular permissions, easy opt-out.
- **Retention limits** (IPP 9); user can delete their data (IPP 6/7).
- **IPP 3A (in force 1 May 2026):** relevant when crowd reports land in Phase 2; scaffold notification copy now.
- **Breach readiness:** log access; document notification path (Privacy Commissioner + affected users).
- **Privacy policy + terms** hosted on the web app, linked in-app; drafts in `docs/legal/`.
- **Store data-safety / privacy-nutrition** content generated for the human to enter (precise location; microphone when Phase 2 ships).

---

## 12. Multi-region future-proofing
- **Units:** internal SI (m, s, km/h); display converts (mph/km/h) via locale/user setting.
- **Jurisdiction as config/data:** per-region config controls units, legality flags (radar detection legal NZ, **banned Australia**), enforcement-tolerance assumptions, data sources, asset types available.
- **Map + data-source abstractions:** MapLibre + OSM global; each region plugs its own ingest adapter (NZTA first).
- **i18n scaffolding** even if English-only at launch.
- Name "Speed Camera NZ" is NZ-specific; expansion rebrands, but the codebase stays region-agnostic under config.

---

## 13. Screens — four-tab layout (clean, professional UI, NOT placeholder)
Ship a deliberate, polished UI in **Phase 1**. Bottom tabs: **Driving · Map · Log · Info**. Onboarding is a first-run flow.

### 13.1 Driving page (default / opens here)
- Large **dynamic speedometer** (Skia) = current GPS speed.
- Posted speed limit (prominent).
- **In an avg-speed zone:** three key figures — **current speed**, **average speed since entering**, **average you must not exceed to avoid a ticket** (`v_max_remaining`) — plus status (LEGAL / EASE OFF / OVER) and distance/time remaining.
- **Distance to assets within the user-set alert range** (direction-filtered).
- **Signal quality indicator** (Good/Fair/Poor).
- **Inline Report prompts** — *visible only when `LIVE_BACKEND_ENABLED=true` (Phase 2)*; hidden/"coming soon" in Phase 1.
- Persistent **Report** button gated by the same flag.
- **MVP excludes routing/prediction** — deferred.

### 13.2 Map page
- MapLibre map (self-hosted PMTiles) of assets nationwide.
- **Multi-select filter** by asset type (+ EV connector, e.g. CCS/CHAdeMO/Type2).
- **Offline-pack download manager** (regional vector tiles).
- Tap an asset for detail / (Phase 2) confirm / report wrong-location.

### 13.3 Log page
- Past **trips** (local by default).
- Per trip: **cameras passed**, zones driven, compliance summary, **potential tickets avoided** (keep "potential").
- Aggregate stats over time (engagement hook).

### 13.4 Info page
- **Settings:** buffer, alert distance (200 m–2 km), voice on/off + cadence, units, direction-filter, offline downloads.
- **Account:** optional sign-in / Pro/paywall stubs (Phase 2 live); tip jar stub OK.
- **Help/guidance:** how average-speed coaching works, permissions rationale, disclaimer, NZTA CC-BY attribution.
- **Privacy controls:** consent management, data deletion, telemetry opt-in.

Design: clean, high-contrast, glanceable, large touch targets, 2xl rounded corners, soft shadows, dark-mode friendly. Voice-first so the screen is rarely read while moving.

---

## 14. Backend, OPEX & monetisation

### 14.1 OPEX-minimising architecture
- **Static layer (cameras, corridors, EV POIs, PMTiles):** published by the Python pipeline as versioned artifacts to a **free CDN** (Cloudflare R2 / GitHub Releases); app downloads + mirrors locally. **No live database required** for Phase 1.
- **Live layer (crowd police/mobile, confirmations, optional accounts):** needs Supabase — **Phase 2**.
- **Consequence:** **v1 launches static-only at near-zero recurring cost** (Apple fee + domain); switch on Supabase for **v1.1**.

### 14.1a Build-but-don't-connect (deferred Supabase activation) — REQUIRED IN PHASE 1
Generate Supabase/live-layer **infrastructure files**, but the app must run **fully without any live backend connection**.
- **Generate now:** migrations (PostGIS schema, crowd `assets`, `reports`, `devices`/`reputation`), edge function stubs, typed client stub, sync/queue scaffolding. Code may exist incomplete for crowd UX — schema must apply via `supabase start`.
- **Gate all live-backend calls behind `LIVE_BACKEND_ENABLED`** (env/config, **default `false`**). When false:
  - App is **static-only**: assets from CDN artifact + local SQLite; Driving/Map/Log fully work with **no Supabase dependency**.
  - Crowd features hidden/"coming soon"; **no Supabase calls**; **no error if Supabase keys are absent**.
- **Flipping to `true`** is a Phase-2 human + OTA step — config only after project exists.
- **Do NOT** create the Supabase project, run migrations against a live instance, or embed real keys.
- Document in `docs/ARCHITECTURE.md` and `docs/SETUP.md` ("Turning on the live backend later").

### 14.2 Monetisation
- **Free core (Phase 1):** average-speed coaching, static camera alerts, map, speedometer, basic trip log.
- **Pro (Phase 2 — RevenueCat + store IAP):** background/hands-free detection, wake-word reporting, unlimited trip history, custom alert profiles, CarPlay/Android Auto, offline packs beyond a limit.
- **Tip jar**, **B2B/fleet**, **anonymised insights**, **affiliate** — later.
- Phase 1: entitlement stubs / paywall scaffolding **off by default** so Phase 2 needs no re-architecture. Full RevenueCat wiring is **not** a Phase-1 success criterion.

---

## 15. Testing & the GPS-trace replay harness (critical)
**Phase 1 required.**
- Ingests recorded/synthetic drives (GeoJSON/NMEA with timestamps + accuracy), feeds them through tracking + map-matching + alert + average-speed engines **headlessly**, asserts correct outputs.
- Canned traces: **Matakana golden corridor** (known answer), **multi-limit corridor**, **tunnel dropout**, **parallel-road ambiguity**, **joined-late**, **poor-signal**.
- Unit-test all `packages/core` maths (§4) with known values.
- Integration tests for the pipeline (validation halts, soft-delete, snapshot rollback).
- E2E smoke test of each of the four tabs.
- CI via GitHub Actions. These tests are the **evidence** the loop-agent scores against (preamble §C).

---

## 16. Config, build & deployment files to generate (Phase 1)
- `app.config.ts` (Expo) with permissions + purpose strings (location when-in-use; microphone deferred to Phase 2 copy).
- `PrivacyInfo.xcprivacy` (required-reason API declarations, incl. UserDefaults CA92.1).
- `eas.json` (**iOS-focused** build + submit profiles; dev/preview/production). Android profile may exist for Expo completeness but is not a Phase-1 store path.
- EAS Update config.
- Supabase migrations + optional **dev-only crowd-layer seed fixtures** for local schema smoke tests (static assets are nationwide from pipeline/CDN, NOT seeded into Supabase). Gated by `LIVE_BACKEND_ENABLED`.
- GitHub Actions: data-pull cron (+ static artifact + PMTiles publish to CDN), CI, EAS build triggers.
- RevenueCat + Sentry config stubs (keys as env vars).
- `.env.example` listing every secret the human must provide.
- `docs/SETUP.md` — ordered **iOS-first** human steps, cross-ref Plan B, with exact `eas build` / `eas submit` commands and where to paste keys; section for later Android + v1.1 flag flip.
- Draft **privacy policy**, **terms**, **disclaimer**, **store-listing copy** (average-speed-first) in `docs/legal/` (individual developer's name from config, not a company).
- Visible **NZTA CC-BY attribution** component in app and web.
- `docs/BUILD_LOG.md` (loop-agent state log).

---

## 17. Explicit "DO NOT / leave to human" boundary
Do **not** attempt (generate instructions instead): creating Apple/Google/Supabase/Expo/RevenueCat/Sentry accounts; entering payment; generating/storing real signing keys/certs; accepting legal agreements; submitting to stores; running Google's 12-tester test; buying a domain; hosting the privacy policy. List each in `docs/SETUP.md`. (No company/D-U-N-S steps — operator enrols as an individual.)

**Phase 1 specifically:** do not treat Android Play Console enrolment, 12-tester recruitment, or Play production as Phase-1 deliverables.

---

## 18. Build order — Phase 1 only
1. Monorepo scaffold + `packages/core` types & average-speed maths + unit tests.
2. Replay harness + golden-corridor test (so everything after is verifiable).
3. Python pipeline (NZTA + Gazette + NSLR + EV Roam) with defensive ETL + integrity checks + static-artifact export **+ PMTiles generation**.
4. Supabase schema/migrations (PostGIS) + optional crowd fixtures — gated, default false (§14.1a). Schema must apply locally; app stays disconnected.
5. Map-matching module + tests.
6. Mobile app: location abstraction, tracking engine wiring, **Driving** tab + speedometer (**iOS** as primary verify target).
7. Alert engine + voice out.
8. **Map** tab (MapLibre + PMTiles + offline packs + filters), **Log** tab, **Info** tab, onboarding. Report UI gated/hidden.
9. Privacy flows, consent, attribution, legal drafts.
10. Web landing + privacy/terms (static).
11. Monetisation stubs only (RevenueCat/Sentry off). Do not build full crowd reporting UX.
12. Build config, EAS (iOS profiles), CI, OTA, `SETUP.md`, store-listing drafts (iOS-first).

Deliver a **buildable, runnable Phase-1 repo** where the only remaining work is the §17 human steps for iOS static v1. Operate under the loop-agent process; keep `docs/BUILD_LOG.md` current; finish with `LOOP COMPLETED` only when all **Phase-1** success criteria score ≥ 8 with cited evidence.

---

## Appendix — Phase 2 handoff prompt (for a later AI pass)

Paste this (plus the relevant Plan A sections) when starting the next coding loop after v1 ships:

> Complete **Phase 2** of Speed Camera NZ against Plan A. Prerequisites: Phase 1 repo exists; human has (or will) create Supabase and set keys. Implement: full crowd reporting UX (§6.1) including two-tap + voice-in + breadcrumb location adjust; edge functions (report submit, confidence calc, decay); sync/offline queue; enable paths when `LIVE_BACKEND_ENABLED=true`; RevenueCat Pro entitlements + tip jar; Android EAS profiles + Play-oriented `SETUP.md` steps (12-tester / 14-day); document background-location phase. Do not create cloud accounts or submit to stores. Update `docs/SETUP.md` "Turning on the live backend" and Android submission. Use the same loop-agent evidence rules; add Phase-2 success criteria for crowd E2E against local Supabase, paywall stubs wired, and Android build profile validity.

Phase 2 does **not** change the average-speed engine contracts or static pipeline unless a bug is found.
