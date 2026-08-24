# Speed Camera NZ — Human Implementation Runbook (Plan B, for Samuel)

> **Purpose.** Plan A tells Opus how to build the repo. This tells **you** everything Opus can't do: accounts, payments, signing keys, legal hosting, store submission, and go-to-market. You launch **as an individual** (personal name as seller), transferring to a company later. Costs are 2026 figures.

---

## 0. Critical path at a glance
Enrolling as an individual removes the D-U-N-S/company blockers. The only long-lead item is:
1. **Google Play 12-tester closed test** — personal accounts (post-13 Nov 2023) must run a closed test with **≥12 testers for 14 continuous days** before production. **Recruit 12 testers on day one.**

**Launch shape:** ship **v1 static-only** (cameras + average-speed coaching + EV chargers; no Supabase, near-zero OPEX), then **v1.1** flips on crowd reporting/police/mobile weeks later.

---

## 1. No company setup required now (plan the later transfer)
- **Launch as an individual sole developer.** Apple **Individual** and Google Play **personal** list your **personal legal name** as seller. No D-U-N-S, no company, no entity website requirement.
- **Later transfer to a company** is supported on both stores but has friction: app must have no pending agreements; some IAP/entitlement states can block transfer; you'll redo banking/tax under the company. **Keep clean records** (signing keys, bundle IDs, receipts).
- **Accountability:** until transfer, **you personally** are the accountable party under the NZ Privacy Act for the privacy policy and data handling.
- When ready to form the company, come back to me for a Companies Office / NZBN / IP-assignment + **store-transfer** checklist.

---

## 2. Confirm the name before anything is hard-coded
"Speed Camera NZ" is descriptive — great for App Store search, weak as a trademark, and NZ-bound.
- [ ] Search App Store + Google Play for "Speed Camera NZ" and variants (collisions / confusingly-similar apps).
- [ ] Check **IPONZ** (iponz.govt.nz); a purely descriptive name is hard to register — consider a distinctive **logo/wordmark** you *can* protect.
- [ ] Check domain + social handles.
- [ ] Accept the trade-off: this name won't travel if you expand beyond NZ (you'd rebrand).
Tell Opus the final display name + code identifier once confirmed.

---

## 3. Accounts & payments (individual)
Use your **personal** legal details and a card in your name.

| # | Account | Cost (2026) | Type | Notes / gotchas |
|---|---|---|---|---|
| 1 | **Domain name** | ~NZ$20–40/yr | Recurring | Hosts privacy policy + landing page. |
| 2 | **Apple Developer Program** | **US$99/yr** | Recurring | Enrol as **Individual** — personal name is seller. No D-U-N-S. Name must match your card. |
| 3 | **Google Play Developer** | **US$25** | One-off | **Personal** account → triggers **12-tester / 14-day** rule. Real credit/debit card only. |
| 4 | **Supabase** | **US$0 for v1 → ~US$25/mo (Pro) at v1.1** | Recurring (deferrable) | Not needed until crowd features switch on (§8). |
| 5 | **Expo EAS** | **US$0** (free tier fine for MVP) | Optional | 30 builds/mo + OTA to 1k users. Self-host CI later if desired. |
| 6 | **Web host** (Cloudflare Pages / Vercel) | **US$0** | Free | Static landing + legal + hosts the static asset artifact + **PMTiles** basemap. |
| 7 | **RevenueCat** | **US$0** to start | Free under threshold | Wraps IAP for Pro tier. |
| 8 | **Sentry** | **US$0** to start | Free tier | Crash/analytics; privacy-safe config. |

**Recurring cost:**
- **v1 (static-only):** ≈ **US$99/yr (Apple) + domain**. Google one-off $25; everything else $0. **Note: map tiles are self-hosted PMTiles → no tile fees.**
- **v1.1 (crowd on):** add **~US$25/mo (Supabase Pro)**.

---

## 4. Website & legal hosting
- **Build:** `apps/web` (Opus builds it). You deploy.
- **Deploy:** connect repo to **Cloudflare Pages / Vercel** (free); point your domain at it. This host also serves the **static asset artifact** and the **PMTiles basemap** the app downloads.
- **Must contain:** landing page (average-speed-first messaging), **privacy policy**, **terms + disclaimer** ("driver aid, not a guarantee; obey posted limits"), **NZTA CC-BY attribution**.
- **You (personally) are accountable** for the privacy policy under the NZ Privacy Act. Read it properly — breach fines up to NZ$10k, Tribunal damages up to NZ$350k make a short legal review worthwhile.

---

## 5. Signing keys & credentials (treat like passwords)
- EAS can auto-manage most signing, but the **Apple certificate and Google upload key belong to your account** — back them up; **they must survive the later company transfer.**
- **Never commit keys.** Create the real `.env` locally; add secrets to **EAS secrets** and **GitHub Actions secrets**.
- Secrets to obtain/paste: Supabase URL + anon + service-role keys (service-role only in backend/CI, and only needed at v1.1); Expo/EAS project id + token; RevenueCat keys; Sentry DSN.
- A **Mac is optional** (EAS builds iOS in the cloud) but handy for debugging.

---

## 6. Store listings & compliance forms (only you can fill)
- [ ] Name, subtitle, description — lead with **average-speed coaching** (the live "max average you can hold"), which Waze/Google Maps/CamWatch don't offer.
- [ ] Screenshots (framed, professional).
- [ ] Category, age rating.
- [ ] **Privacy nutrition labels (Apple) / Data-safety (Google):** declare precise location (background at phase 2), microphone (v1.1), analytics. Opus provides content.
- [ ] Privacy policy URL (§4).
- [ ] Accept Developer Distribution Agreement + tax/banking (personal, for Pro payout).

**Rejection-avoidance (~35% first-time):** justify permissions in purpose strings; include privacy policy + `PrivacyInfo.xcprivacy`; ship a **finished-looking** four-tab UI; differentiate (average-speed-first) to dodge "spam/duplicate"; Pro tier must use IAP, not external links.

---

## 7. Build & submit (commands in `docs/SETUP.md`)
1. `eas build --platform ios` and `--platform android`.
2. Internal test / TestFlight.
3. **Google:** run the **closed test, ≥12 testers, 14 continuous days**.
4. `eas submit` to App Store Connect / Play Console.
5. Complete listings (§6); submit for review.
6. Respond to feedback; resubmit.
7. **OTA** (`eas update`) for JS fixes post-launch without re-review — also how you ship the v1→v1.1 flag flip.

---

## 8. Low-OPEX launch + how "switch on" works
Opus builds the backend split so cost is minimised:
- **Static layer** (all cameras, corridors, EV POIs, **PMTiles basemap**) is published as **versioned files to a free CDN** by the weekly GitHub Actions pipeline — **no database cost, no tile fees.**
- **Live layer** (crowd police/mobile, confirmations, optional accounts) is the **only** part needing Supabase.
- **v1:** launch static-only at **~US$99/yr + domain**. The crowd/reporting UI is built but **hidden** behind `LIVE_BACKEND_ENABLED=false` — the app makes **no Supabase connection**.
- **v1.1 activation (your steps):** (1) create the Supabase project, (2) apply the pre-written migrations, (3) set the keys, (4) set `LIVE_BACKEND_ENABLED=true` and push an **OTA update**. Crowd features light up with **no code changes**. Full details in `docs/SETUP.md` → "Turning on the live backend later".

**Your only ongoing ops:** confirm the GitHub Actions cron is enabled; watch for **"pull halted"** flags (the >5% change safety trip needs a human glance); occasionally sanity-check new average-speed corridors against NZTA Gazette notices as the network grows toward ~200 cameras by 2027.

---

## 9. Go-to-market — beating CamWatch NZ
**Lead with (v1):**
- **Average-speed coaching** — the live "max average you can hold". Waze explicitly doesn't show average speed; CamWatch lists alerts, not coaching. **This is your moat and it's fully in v1.**
- **Accurate GPS speedometer** (car speedos over-read by 5–10%).
- **Trust framing** — user-selected safety buffer + "we tell you when we're not sure" signal honesty.

**Fast-follow (v1.1):**
- **Two-tap / voice reporting with adjustable location** (drag along your own breadcrumb trail) — the reporting-UX wedge over CamWatch. Market this hard when it lands.

**Tactics:**
- **Seed Auckland hard first (flash density)** — static + average-speed layer is full from NZTA day one, so the map is never empty even in v1.
- **Move fast** to beat CamWatch's "coming soon" to market with v1; announce v1.1 reporting as a momentum beat.
- Target r/newzealand, Facebook driving groups, motoring press; ride NZTA camera-expansion news (2026–27) as PR pegs.
- Emphasise **compliance/road-safety** (matches NZTA messaging; keeps Apple + public onside) over "dodge tickets."

**Honest reality:** you won't beat Waze/Google Maps on breadth or crowd size — win on average-speed coaching + NZ polish + execution speed. CamWatch is the direct threat; crowd cold-start is the real risk, mitigated by the full static layer and by deferring reliance on crowd data to v1.1.

---

## 10. Dependency-ordered timeline
| When | Do |
|---|---|
| **Day 1** | Confirm name (§2); buy domain; recruit ≥12 Play testers; create Apple (Individual) + Google Play (personal) accounts. |
| **Week 1** | Hand Preamble + Plan A to Opus; it builds the repo (loop-agent). Set GitHub secrets; deploy web + privacy policy; publish static artifact + PMTiles to CDN. |
| **Week 1–2** | First `eas build`; internal testing; start Google 14-day closed test. |
| **Week 2–3** | Store listings, data-safety forms; QA via replay harness. **Submit v1 static-only** (no Supabase cost). |
| **Week 3–4** | Respond to review; **launch v1**, soft-launch Auckland; begin marketing. |
| **Weeks 4–8** | Stand up Supabase; flip `LIVE_BACKEND_ENABLED=true`; OTA **v1.1** with crowd reporting; market the reporting UX. |
| **Later** | Pro tier (RevenueCat); expand crowd beyond Auckland; plan company transfer; consider UK/AU (rebrand + data adapters). |

---

## 11. Things to come back to me about
- Company formation + **store-transfer** checklist when moving off your personal name.
- Privacy policy + disclaimer review before hosting.
- Store-listing copy polish (average-speed-first).
- Pro-tier pricing and tip-jar amounts.
- Fuel-station data (revisit post-MVP: OSM POIs vs crowd-source).
- UK/AU expansion (data adapters + rebrand).
- Any tweaks to Plan A after you've read it.

---

### Quick reference — what Opus delivers vs what you do
| Opus (Plan A) | You (Plan B) |
|---|---|
| Entire codebase, backend schema (gated off), pipeline (+ CDN artifact + PMTiles), tests, replay harness, config, legal drafts, `SETUP.md`, `BUILD_LOG.md` | All accounts + payments (individual), signing keys, host website/privacy policy + CDN artifacts, store listings + compliance forms, run 12-tester test, submit, marketing, v1.1 flag-flip, later company transfer |
