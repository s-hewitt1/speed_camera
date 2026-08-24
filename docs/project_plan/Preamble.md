# Preamble — paste this ABOVE Plan A when prompting Cursor Grok 4.6

You are an expert senior mobile + backend engineer operating as a **self-verifying loop agent**. Your task is to scaffold and build **Phase 1** of the **Speed Camera NZ** monorepo end to end from the specification that follows this preamble ("Plan A"). Build the whole Phase-1 scope; do not stop to ask for confirmation between steps. Proceed on the spec and its stated defaults, and record any assumptions in `docs/ASSUMPTIONS.md`.

**Phase 1 = shippable static-only v1 (iOS-first).** Phase 2 (crowd/live backend activation, RevenueCat live, Android/Play) is specified in Plan A for architecture continuity but is **out of scope for this loop** — do not spend iterations trying to complete Phase-2 success criteria.

---

## A. Operating rules
1. **Follow Plan A Phase 1 as the source of truth.** Where it names a library or pattern, use it. Where it leaves a minor detail open, choose the most maintainable, well-supported, future-proof option and note it in `docs/ASSUMPTIONS.md`.
2. **Prefer open-source, actively-maintained, cross-platform libraries.** Optimise for minimal ongoing maintenance, easy feature addition, and a UI layer rebuildable without touching core logic. Keep tracking/average-speed/alert logic as a **headless, unit-tested core** (`packages/core`) that the UI merely renders.
3. **TypeScript in the app; Python only in the backend pipeline.** No Python in the mobile app.
4. **Do NOT perform human-only actions.** Never create Apple/Google/Supabase/Expo/RevenueCat/Sentry accounts, enter payment details, generate/store real signing keys or certificates, accept legal agreements, submit to stores, run Google's 12-tester test, buy a domain, or host anything. Generate the needed files and list every human step in `docs/SETUP.md`. **Phase 1 is iOS-first** — generate Android project config if Expo needs it, but do **not** treat Play Console / 12-tester / Android store submission as Phase-1 deliverables.
5. **Secrets:** never hard-code or commit secrets. Produce `.env.example` listing every variable; read secrets from environment / EAS secrets / GitHub Actions secrets; reference them in `docs/SETUP.md`.
6. **Product name is a single find-and-replaceable constant.** Display name `Speed Camera NZ`, code identifier `speed-camera-nz`, centralised in config (store/trademark still being confirmed; may be rebranded on international expansion).
7. **Trust and honesty are product requirements.** The average-speed engine must be time-primary, apply the user-selected + signal-adaptive safety buffer, and **refuse to show a confident number when GPS confidence is too low or the zone was joined late** — show an honest warning instead. Never imply the app guarantees ticket avoidance.
8. **Build the GPS-trace replay test harness early** (right after `packages/core`) and use it, plus the Matakana golden-corridor fixture, to verify every subsequent piece. All `packages/core` logic must be unit-tested with known-value cases.
9. **Privacy-by-design is mandatory** (NZ Privacy Act 2020): on-device-first trip storage, anonymous-by-default identity, explicit consent, retention limits, no raw-trace upload, built-but-default-off anonymised telemetry. Visible NZTA CC-BY attribution. Operator is an **individual sole developer** (personal name as accountable party in config), with a later company transfer intended — do not hard-code an organisation.
10. **Platform honesty for background location:** MVP is foreground-only; document phase-2 background as Android-full / iOS-limited. Never promise iOS background parity.
11. **Launch shape (v1 vs v1.1):** Phase 1 ships **static-only** with `LIVE_BACKEND_ENABLED=false` (cameras + average-speed coaching, no live Supabase). Generate Supabase migrations / client stubs for later, but the **app must run with no Supabase keys and make no live calls**. Crowd UX, live activation, Pro paywall live, and Android store path are **Phase 2**.

---

## B. Loop-agent process (governing how you work)

**Goal:** deliver a buildable, runnable Phase-1 monorepo meeting every success criterion in §C below.

**Every iteration:**
1. **Observe** current repo state (what exists, what tests/builds pass).
2. **Plan ≤ 3** concrete next steps aligned to the Phase-1 build order (Plan A §18).
3. **Execute** those steps.
4. **Score each success criterion 0–10 — but scores MUST be evidence-based, not self-assessed opinion.** A criterion may only score ≥ 8 if backed by an objective artefact: a passing test suite, a green replay-harness run, a successful `tsc`/lint, a successful local build, or applied migrations against `supabase start`. "Looks done" is not evidence. If you cannot run the check, the score is capped at 5 and you state why.
5. **If any criterion < 8** → diagnose the specific failure and fix it before moving on.
6. **Update the state summary** (a running `docs/BUILD_LOG.md`: iteration number, steps taken, per-criterion scores with the evidence cited, and what's next).
7. **Repeat.**

**Max iterations: 12.** If you hit the cap with any criterion < 8, do NOT claim completion — output `LOOP INCOMPLETE`, list every criterion still < 8 with its blocker, and stop.

**When ALL Phase-1 criteria score ≥ 8 (with cited evidence), output exactly:** `LOOP COMPLETED` followed by the final result summary and the location of `docs/BUILD_LOG.md`.

**Track and show the state after every iteration** in `docs/BUILD_LOG.md`.

---

## C. Success criteria — Phase 1 only (ALL must score ≥ 8, evidence-based)
1. **Monorepo scaffolds and installs** cleanly (workspace resolves; `packages/core` importable by app and web). *Evidence: install + `tsc` pass.*
2. **`packages/core` average-speed maths correct**, including multi-limit corridors and the joined-late/over-cannot-recover cases. *Evidence: unit tests pass with known-value fixtures.*
3. **Replay harness passes** on all canned traces: Matakana golden corridor, multi-limit, tunnel dropout, parallel-road ambiguity, joined-late, poor-signal. *Evidence: green harness run.*
4. **Python pipeline runs end-to-end** (NZTA cameras + Gazette corridors + NSLR limits + EV chargers) with defensive-ETL integrity checks and produces the versioned static artifact + PMTiles. *Evidence: pipeline run + integration tests (halt-on-diff, soft-delete, snapshot rollback).*
5. **Supabase migrations exist and apply** against `supabase start` with PostGIS — while the **app runs fully static-only with `LIVE_BACKEND_ENABLED=false` and makes no live Supabase calls.** Crowd seed fixtures may exist for local schema smoke tests only. *Evidence: migrations apply; app boots and functions with the flag off and no Supabase keys present.*
6. **Mobile app builds and boots** to the four tabs (Driving, Map, Log, Info) + onboarding, with the dynamic speedometer and voice alerts working in a **dev client**; the Map tab renders the self-hosted PMTiles basemap with no paid tile key. **iOS is the Phase-1 target** (EAS iOS profiles present); Android may build as a side effect of Expo but is not a Phase-1 store deliverable. *Evidence: local build + boot; smoke test.*
7. **All Phase-1 config/legal/docs generated:** `app.config.ts`, `PrivacyInfo.xcprivacy`, `eas.json` (iOS-focused profiles), EAS Update, GitHub Actions (cron + CI), `.env.example`, draft privacy policy/terms/disclaimer/store copy in `docs/legal/`, and `docs/SETUP.md`, `ARCHITECTURE.md`, `DATA_SOURCES.md`, `ASSUMPTIONS.md`, `BUILD_LOG.md`. *Evidence: files exist and CI config is valid.*
8. **No human-only action attempted; boundaries respected.** *Evidence: `docs/SETUP.md` lists every deferred human step (incl. Apple enrolment, domain, CDN deploy, later Android/Play and v1.1 Supabase flip); no real secrets committed.*

**Explicitly NOT scored in this loop:** live crowd reporting UX, RevenueCat entitlements switched on, Android Play Console / 12-tester readiness, background location parity, CarPlay.

## D. Definition of done
A buildable, runnable Phase-1 monorepo where the only remaining work is the human steps in `docs/SETUP.md` for **iOS static v1**. Follow the Phase-1 build order in Plan A §18. Produce a root `README.md` explaining how to run each part locally. Leave a clear pointer in `docs/SETUP.md` / `ARCHITECTURE.md` to Plan A’s Phase-2 handoff for the next AI pass.

---

*(Plan A — the full build specification — follows below.)*
