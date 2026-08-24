# Speed Camera NZ — Human Implementation Runbook (Plan B, for Samuel)

> **Purpose.** Plan A tells Cursor Grok 4.6 how to build the repo (Phase 1). This tells **you** everything the AI can't do: accounts, payments, signing keys, legal hosting, store submission, and go-to-market. You launch **as an individual** (personal name as seller), transferring to a company later. Costs are 2026 figures.
>
> **Locked decisions:** **iOS first**; **phased** (static v1 now → crowd/live + Android later). Android Play’s 12-tester rule is **not** on the critical path for v1.

---

## 0. Critical path at a glance (iOS-first)

Longest Phase-1 human items are enrolment and review — not Play testers:

1. **Apple Developer Program (Individual)** — US$99/yr; enrol early (approval can take a day or more).
2. **Domain + hosted privacy policy URL** — required for App Store listing.
3. **Hand Preamble + Plan A to Grok 4.6** — AI builds Phase 1; you only run human steps in `docs/SETUP.md`.

**Launch shape:** ship **v1 static-only on iOS** (cameras + average-speed coaching + EV chargers; no Supabase; near-zero OPEX), then **v1.1** flips on crowd reporting, and **Android** follows when you are ready to recruit Play testers.

---

## 1. Buy / do outside the code — Phase 1 (minimum)

Do these yourself. Everything else is AI or deferred.

### Must buy / pay
| Item | Cost (2026) | When |
|---|---|---|
| **Domain name** | ~NZ$20–40/yr | Day 1 |
| **Apple Developer Program (Individual)** | **US$99/yr** | Day 1 — personal name = seller; card name must match |
| **Google Play Developer** | **US$25** one-off | **Defer** until Android phase |
| **Supabase** | US$0 for v1 → ~US$25/mo Pro at v1.1 | **Defer** until crowd/live |
| Expo EAS / Cloudflare Pages or Vercel / RevenueCat / Sentry | US$0 free tiers for MVP | As needed |

**Phase-1 recurring cost:** ≈ **US$99/yr (Apple) + domain**. Map tiles are self-hosted PMTiles → **no tile fees**.

### Must do (no AI substitute)
1. **Confirm the name** (or accept `Speed Camera NZ`) — quick App Store / Play / IPONZ / domain / handle check (§2).
2. **Buy domain** and later point DNS at the web host.
3. **Enrol Apple Developer (Individual)** and complete agreements / tax / banking when needed for paid apps.
4. **Create Expo / EAS account** (free) when `SETUP.md` asks; paste tokens into EAS secrets.
5. **Deploy** `apps/web` + privacy/terms + **CDN for static artifact + PMTiles** (Cloudflare Pages / Vercel or R2 / GitHub Releases — free).
6. **Read and host** the privacy policy — **you personally** are the NZ Privacy Act accountable party until company transfer. Short legal review is worthwhile.
7. **Paste secrets** from `.env.example` into local `.env`, EAS secrets, and GitHub Actions secrets (never commit real secrets).
8. **Run** `eas build` / TestFlight / App Store listing + submit (exact commands in `docs/SETUP.md` after the AI pass).
9. **Screenshots + store copy** — AI drafts text; you capture screenshots and paste into App Store Connect.
10. **Enable GitHub Actions** cron for the data pipeline; glance at rare **"pull halted"** flags (>5% upstream change).

### Explicitly not required for Phase-1 launch
- Recruiting ≥12 Google Play testers / 14-day closed test
- Creating a Supabase project or paying for Pro
- Forming a company / D-U-N-S
- Android store submission
- Turning on RevenueCat / Pro IAP (optional after v1)

---

## 2. Confirm the name before anything is hard-coded
"Speed Camera NZ" is descriptive — great for App Store search, weak as a trademark, and NZ-bound.
- [ ] Search App Store (+ optionally Play) for "Speed Camera NZ" and variants.
- [ ] Check **IPONZ** (iponz.govt.nz); consider a distinctive **logo/wordmark** you can protect.
- [ ] Check domain + social handles.
- [ ] Accept the trade-off: this name won't travel if you expand beyond NZ (you'd rebrand).

Tell the AI the final display name + code identifier once confirmed (defaults in Plan A: `Speed Camera NZ` / `speed-camera-nz`).

---

## 3. No company setup required now (plan the later transfer)
- **Launch as an individual sole developer.** Apple **Individual** lists your **personal legal name** as seller.
- **Later transfer to a company** is supported but has friction (pending agreements, IAP states, banking/tax redo). **Keep clean records** (signing keys, bundle IDs, receipts).
- **Accountability:** until transfer, **you personally** are the accountable party under the NZ Privacy Act.
- When ready to form the company, come back for a Companies Office / NZBN / IP-assignment + **store-transfer** checklist.

---

## 4. Website, legal hosting & CDN
- **Build:** `apps/web` (AI builds it). You deploy.
- **Deploy:** connect repo to **Cloudflare Pages / Vercel** (free); point your domain at it. This host (or R2 / GitHub Releases) also serves the **static asset artifact** and the **PMTiles basemap** the app downloads — **no paid tile key**.
- **Must contain:** landing page (average-speed-first messaging), **privacy policy**, **terms + disclaimer** ("driver aid, not a guarantee; obey posted limits"), **NZTA CC-BY attribution**.
- Breach fines / Tribunal damages make a short legal review of the privacy policy worthwhile before you rely on it in production.

---

## 5. Signing keys & credentials (treat like passwords)
- EAS can auto-manage most signing, but the **Apple certificate** belongs to your account — back it up; **it must survive the later company transfer.**
- **Never commit keys.** Create the real `.env` locally; add secrets to **EAS secrets** and **GitHub Actions secrets**.
- Phase-1 secrets typically: Expo/EAS project id + token; optional Sentry DSN. Supabase URL/keys only when you start Phase 2 / v1.1. RevenueCat when Pro goes live.
- A **Mac is optional** (EAS builds iOS in the cloud) but handy for debugging on device.

---

## 6. App Store listing & compliance (iOS Phase 1)
- [ ] Name, subtitle, description — lead with **average-speed coaching** (the live "max average you can hold").
- [ ] Screenshots (framed, professional).
- [ ] Category, age rating.
- [ ] **Privacy nutrition labels:** declare precise location (background only if/when Phase 2 ships it); microphone when crowd voice-in ships.
- [ ] Privacy policy URL (§4).
- [ ] Accept Developer Distribution Agreement + tax/banking (personal).

**Rejection-avoidance:** justify permissions in purpose strings; include privacy policy + `PrivacyInfo.xcprivacy`; ship a **finished-looking** four-tab UI; differentiate (average-speed-first); if Pro ships later, use IAP only — no external payment links on iOS.

---

## 7. Build & submit — iOS Phase 1 (commands in `docs/SETUP.md`)
1. `eas build --platform ios`.
2. Internal test / TestFlight.
3. Complete App Store listing (§6); `eas submit` / App Store Connect submit for review.
4. Respond to feedback; resubmit.
5. **OTA** (`eas update`) for JS fixes post-launch without re-review — also how you ship the v1→v1.1 flag flip later.

**Android (later phase):** enrol Play (US$25), recruit **≥12 testers for 14 continuous days**, then `eas build --platform android` / closed test / production. Start recruiting when you commit to an Android date — not on Day 1 for iOS-first.

---

## 8. Low-OPEX launch + how "switch on" works
- **Static layer** (cameras, corridors, EV POIs, **PMTiles**) → versioned files on a **free CDN** via weekly GitHub Actions — **no database cost, no tile fees.**
- **Live layer** (crowd police/mobile) → **Supabase** only when you want v1.1.
- **v1:** launch static-only on **iOS** at **~US$99/yr + domain**. Crowd UI built/hidden behind `LIVE_BACKEND_ENABLED=false` — **no Supabase connection**.
- **v1.1 activation:** (1) create Supabase project, (2) apply pre-written migrations, (3) set keys, (4) set `LIVE_BACKEND_ENABLED=true` and push an **OTA update**. Details in `docs/SETUP.md`.

**Ongoing ops:** confirm GitHub Actions cron is enabled; watch for **"pull halted"** flags; occasionally sanity-check new average-speed corridors against NZTA Gazette notices.

---

## 9. Go-to-market — beating CamWatch NZ
**Lead with (v1 / iOS):**
- **Average-speed coaching** — the live "max average you can hold". **This is your moat and it's fully in Phase 1.**
- **Accurate GPS speedometer** (car speedos over-read by 5–10%).
- **Trust framing** — user-selected safety buffer + "we tell you when we're not sure."

**Fast-follow:**
- **v1.1** two-tap / voice reporting with adjustable location — market hard when it lands.
- **Android** once the Play 12-tester clock is done.

**Tactics:** seed awareness in Auckland (static layer is nationwide from NZTA day one); target r/newzealand, Facebook driving groups, motoring press; ride NZTA camera-expansion news; emphasise **compliance/road-safety** over "dodge tickets."

**Honest reality:** you won't beat Waze/Google Maps on breadth — win on average-speed coaching + NZ polish + execution speed. CamWatch is the direct threat; deferring crowd to v1.1 avoids cold-start blocking the launch.

---

## 10. Dependency-ordered timeline (iOS-first, phased)

| When | Do |
|---|---|
| **Day 1** | Confirm name (§2); buy domain; enrol **Apple Developer (Individual)**. Do **not** block on Play testers. |
| **Week 1** | Hand **Preamble + Plan A** to **Cursor Grok 4.6**; it builds Phase 1 (loop-agent). Set GitHub/EAS secrets; deploy web + privacy policy; publish static artifact + PMTiles to CDN. |
| **Week 1–2** | First `eas build` (iOS); TestFlight; QA via replay harness + device. |
| **Week 2–3** | App Store listing + data-safety forms; **submit v1 static-only** (no Supabase cost). |
| **Week 3–4** | Respond to review; **launch v1 on iOS**; soft-launch Auckland; begin marketing. |
| **After v1** | Optional: enrol Play + recruit 12 testers (start 14-day clock). Stand up Supabase; flip `LIVE_BACKEND_ENABLED=true`; OTA **v1.1**; hand Plan A Phase-2 appendix to AI if code still needed. |
| **Later** | Pro tier (RevenueCat); company transfer; UK/AU (rebrand + data adapters). |

---

## 11. Things to come back to me about
- Company formation + **store-transfer** checklist when moving off your personal name.
- Privacy policy + disclaimer review before hosting.
- Store-listing copy polish (average-speed-first).
- Pro-tier pricing and tip-jar amounts.
- Android launch timing + Play 12-tester logistics.
- Fuel-station data (revisit post-MVP).
- UK/AU expansion (data adapters + rebrand).
- Tweaks to Plan A after you've read it.

---

### Quick reference — what the AI delivers vs what you do

| Cursor Grok 4.6 (Plan A Phase 1) | You (Plan B Phase 1) |
|---|---|
| Monorepo, `packages/core`, replay harness, pipeline (+ CDN artifact + PMTiles), four-tab iOS-capable app, gated Supabase schema (disconnected), legal drafts, iOS EAS/CI config, `SETUP.md`, `BUILD_LOG.md` | Name confirm, domain, Apple enrolment, deploy web/CDN, secrets, TestFlight / App Store submit, screenshots, marketing, rare pipeline halt glances |
| **Later AI pass (Phase 2 appendix)** | **Later you:** Play account + 12 testers, Supabase project + flag flip, Pro IAP live, company transfer |
