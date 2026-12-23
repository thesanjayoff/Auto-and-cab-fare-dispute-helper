# Kattanam Thunai (கட்டணம் துணை)

A mobile-first, offline-ready, installable Progressive Web App (PWA) that estimates auto-rickshaw and cab fares in Chennai and Tamil Nadu using **sourced, dated government rule data**. Built to help riders and drivers reach calm, informed agreements — **no ads, no tracking, no data sales, and no payments handled**.

> **Important Disclaimer:** Estimates shown by this app are **for information only and are NOT the legal fare**. Actual fares depend on the calibrated meter and the official rules in force at the time of travel. This app is **not legal advice**, **does not file complaints**, and **never accuses anyone** of wrongdoing.

The app name lives in a single config constant: [`src/config/appConfig.ts`](src/config/appConfig.ts) (`APP_NAME` / `APP_NAME_TA`).

---

## Quick Start

```bash
npm install
npm run dev
```

Build production bundle & PWA:
```bash
npm run build
npm run preview
```

Run checks, unit tests, and automated evaluation:
```bash
npm run validate:rules
npm run check:copy
npm test
npm run eval:all
```

Diff two fare rule versions:
```bash
npm run diff:rules -- src/rules/data/tn-auto-2013-go611.json src/rules/data/tn-auto-2026-go366.json
```

---

## Official Fare Rules & Source Provenance

All fare calculations come strictly from versioned JSON files under [`src/rules/data/`](src/rules/data/) — **no rates are hardcoded in code**.

| Rule file | Order / Reference | Effective range | Status | Notes |
|---|---|---|---|---|
| `tn-auto-2026-go366.json` | G.O. (Ms) No. 366, Home (Transport-I), 27 Oct 2026 ([Gazette PDF](https://www.stationeryprinting.tn.gov.in/extraordinary/2026/466_Ex_II_2_2026.pdf)) | `2026-10-27` → present | `verified_gazette` (cross-checked 2026-12-23) | ₹50 first 1.8 km, ₹25/km thereafter, ₹1/min waiting, 1.5× night (10 PM–5 AM). 6-month meter recalibration window. |
| `tn-auto-2026-go366-ghat.json` | G.O. (Ms) No. 366 (Ghat roads) | `2026-10-27` → present | `verified_gazette` | ₹60 first 1.8 km, ₹30/km thereafter (1.2× base), ₹1/min waiting, 1.5× night. |
| `tn-auto-2013-go611.json` | G.O. (Ms) No. 611, Home (Transport-V), 25 Aug 2013 | `2013-08-25` → `2026-10-26` | `secondary_verified` | Historical Chennai order. Conflict logged: blogs often mis-cite "G.O. 631". |
| `tn-auto-2014-go772.json` | G.O. (Ms) No. 772 (`No. II(2)/HO/607(b)/2014`), 16 Oct 2014 | `2014-10-16` → `2026-10-26` | `secondary_verified` | Historical districts order. Conflict logged: suffix `607(b)` sometimes cited as "G.O. 607". |
| `morth-mvag-2025.json` | MoRTH Motor Vehicles Aggregator Guidelines, 2025 (1 Jul 2025) | `2025-07-01` → present | `secondary_verified` | Context only (NOT a fixed fare). Dynamic pricing guidance: 0.5×–2×; driver payout floor ≥80% own vehicle; cancellation cap ₹100 (state adoption required). |
| `tn-taxi-reference-example.json` | `EXAMPLE-REFERENCE-ONLY` | reference | `needs_verification` (`isExample: true`) | No single uniform statewide G.O. AC sedan/SUV call-taxi tariff verified; clearly badged as an editable reference example. |
| `tn-airport-prepaid-reference.json` | `MAA-PREPAID-REFERENCE-CHECK-COUNTER` | reference | `needs_verification` | Approximate zone guide for Chennai Airport prepaid counter; always verify the live terminal counter board. |
| `example-auto-demo.json` | `DEMO-EXAMPLE-000` | demo | `example_only` | Fictional rule file for testing multi-slab logic & demo walkthroughs. |

### Updating Rules for a New Notification
1. Create a new JSON file in `src/rules/data/` matching `FareRuleSchema` ([`src/rules/schema.ts`](src/rules/schema.ts)).
2. Set `effectiveTo` on the superseded rule to the day before the new order's `effectiveFrom`.
3. Register the file in [`src/rules/registry.ts`](src/rules/registry.ts).
4. Run `npm run validate:rules`, `npm run diff:rules -- <old> <new>`, and `npm test`.
5. For remote/signed updates, bundle rules with a SHA-256 digest; `verifyRuleBundleIntegrity()` rejects tampered bundles before import.

---

## Self-Hostable Routing Backend (OSRM / Valhalla)

The app works **immediately offline on first run** using the curated OpenStreetMap-derived Chennai/TN place index ([`src/routing/places.ts`](src/routing/places.ts)) with Tamil/English transliteration search and a corridor circuity estimator.

For road-network routing in Docker, see [`routing/README.md`](routing/README.md) and [`routing/docker-compose.yml`](routing/docker-compose.yml).
- **Attribution:** `© OpenStreetMap contributors` (Open Database License, ODbL).

---

## Privacy & Security Design

Plain-language privacy design aligned with India's **Digital Personal Data Protection (DPDP) Act** *(informational only — not legal advice)*:
- **Zero ads, zero analytics, zero telemetry, zero payment handling.**
- Strict `Content-Security-Policy` in [`index.html`](index.html) blocks arbitrary third-party connections (`connect-src 'self' http://localhost:* http://127.0.0.1:*`).
- **Trip history is OFF by default.** When opted in, records stay on the device inside an **AES-GCM + PBKDF2 encrypted vault** (`src/security/vault.ts`) with full export and permanent wipe.
- **GPS trace mode is opt-in per trip** and can be discarded immediately.
- **Photo metadata stripping:** Meter and vehicle number-plate photos are re-encoded via `HTMLCanvasElement` (`src/security/exifStripper.ts`) to strip EXIF/GPS tags. Faces and private conversations are explicitly discouraged.
- **Voice adapters** (Offline Web Speech, Bhashini, Sarvam AI) keep API keys solely in `.env` (never committed) and **always show a confirm screen**.
- **Optional local AI helper** is **off by default**, redacts PII before preview, strips prompt-injection phrases, cites stored rule files, and never computes fares.

---

## Evaluation Status (Honest Reporting)

| Check | Status | Details |
|---|---|---|
| **Rule schema & contiguity validator** | Automated & passing | 8/8 rule files pass with 0 errors (`npm run validate:rules`). |
| **Unit tests (engine, routing, security, cab checker, trace, OCR cleanup, AI guardrails)** | Automated & passing | 34/34 tests pass (`npm test`), including worked examples, slab boundaries, midnight-spanning night windows, date-based rule switching, and tampered-bundle rejection. |
| **Neutral copy check (EN + TA)** | Automated & passing | 153 EN + 153 TA translation keys scanned; 0 accusatory terms (`npm run check:copy`). |
| **Synthetic fixture ride accuracy** | Automated & passing | `npm run eval:all` validates 36 synthetic/anonymized fixture rides: 100% formula match, 100% within range. |
| **Field eval: 100+ real rides, 50+ odometer routes, 200+ meter photos, 10 riders + 5 drivers usability, native Tamil copy review, live network capture audit** | **Pending field study** | Not fabricated in software; use `scripts/run-evaluation.ts` and real anonymized CSV/image datasets to execute before public release. |

### Known Limitations
- Second-person verification of the full scanned Gazette PDF text for G.O. (Ms) No. 366 (exact free waiting minutes, rounding increment, heavy luggage wording) is still recommended before public launch.
- Bhashini and Sarvam AI ASR adapters require server-side proxy endpoints and valid API keys to send recorded audio.
- On-device meter photo comparison currently relies on OCR-text post-processing + mandatory human confirmation rather than a bundled neural OCR weight (to keep the PWA tiny on low-end Android phones).
- Historical transport helpline numbers (such as `1800-425-5430` and Traffic WhatsApp `+91 9003130103`) are marked `needs_verification` because official numbers change periodically.

---

## Licence
- Application code: MIT
- OpenStreetMap-derived place/routing data: ODbL (`© OpenStreetMap contributors`)
