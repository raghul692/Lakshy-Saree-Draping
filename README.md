# Lakshy Saree Draping

> **South Indian Luxury Bridal Saree Draping & Pre-Pleating Atelier Platform**
> Pallikaranai, Chennai · Led by **Saree Drapist Mrs. Poonguzhali**

[![Live Production](https://img.shields.io/badge/Live-lakshysareedraping.vercel.app-632C43?style=flat-square)](https://lakshysareedraping.vercel.app/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%2017%20%7C%20Deno%20Edge-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![WCAG 2.2 AA](https://img.shields.io/badge/Accessibility-WCAG%202.2%20AA-2E6B4E?style=flat-square)](https://www.w3.org/WAI/standards-guidelines/wcag/)

**Live Production URL:** [https://lakshysareedraping.vercel.app/](https://lakshysareedraping.vercel.app/)

**Lakshy Saree Draping** pairs an editorial public storefront and request-based booking platform with a 2FA-protected, 3-role internal studio operations portal. Customers pay **₹0 online**—every Pre-Pleating and Bridal/Event Draping request (`LSD-YYYY-XXXX`) is scheduled in `Asia/Kolkata` (IST), guarded against daily capacity exhaustion and `blocked_dates`, confirmed personally by the studio owner, and tracked end-to-end with `.ics` calendar export, WhatsApp pre-filled handoffs, a live status tracker (`/track-booking`), and a zero-PII shareable bridal pass (`/share/:ref`).

---

## Table of Contents

1. [Core Product Capabilities](#core-product-capabilities)
2. [System Architecture & Trust Boundaries](#system-architecture--trust-boundaries)
3. [Tech Stack](#tech-stack)
4. [Repository Structure](#repository-structure)
5. [Database Schema, RPCs & Edge Functions Reference](#database-schema-rpcs--edge-functions-reference)
6. [Local Development & Environment Configuration](#local-development--environment-configuration)
7. [Database Migrations & Edge Function Deployment](#database-migrations--edge-function-deployment)
8. [Security, Accessibility & Quality Standards](#security-accessibility--quality-standards)

---

## Core Product Capabilities

### Public Storefront & Self-Service Tools
- **Editorial Storefront (`Home`, `About`, `Services`, `ServiceDetail`, `Offers`):** Asymmetric couture hero with craft hotspot pins, desktop-pinned GSAP scrollytelling (`45 min → 3 min` bridal readiness), procedural Three.js `SilkWaveCanvas` with WebGL fallback, Founder spotlight, and dynamic rates/copy loaded from `site_settings`.
- **Interactive Planning & Pricing Tools:**
  - `PriceEstimator`: Live INR quote preview across Pre-Pleating vs. Bridal & Group Draping, fabric complexity add-ons (Heavy Zari, 9-Yard Madisar), 12h Express priority, and automatic `5+` / `10+` saree tier discounts.
  - `TrousseauBuilder`: Multi-saree wedding bundle builder that pre-fills booking wizard drafts directly.
- **Responsive Lookbook Gallery (`Gallery`, `GalleryViewer`):** Filterable portfolio powered by responsive `<picture>` assets (`480w` / `800w` AVIF + WebP), `LookDetailStudio` with a `2.2×` magnifier loupe, and URL-shareable shortlists (`ShortlistDrawer`).
- **Concierge, Tracking & Post-Service Care:**
  - `TrackBooking`: Lookup by booking reference (`LSD-YYYY-XXXX`) and registered phone digits via `track_booking_status`, displaying individual saree progress (`booking_saree_items`) and status timeline.
  - `ShareBookingPass` (`/share/:ref`): Read-only schedule pass for family and makeup artists via `get_shareable_booking_pass` (hides phone, email, street address, and billing).
  - `BookingCsatWidget`: 1-tap post-booking/tracking feedback (`submit_booking_csat`).
  - `Contact`, `FAQ`, `BookingHelp`, `GuidesHub`/`GuideArticle`, `OccasionLanding`, `PartnerBrandKit`, and `LegalHub` (`/legal/privacy-policy`, `/legal/terms-conditions`, `/legal/cancellation-policy`).

### Multi-Step Booking Wizards
- **Pre-Pleating (`/booking/pre-pleating/step-1`..`4`)** and **Bridal & Event Draping (`/booking/draping/step-1`..`4`)** wizards with `localStorage` draft preservation, unbundled consent checkboxes (optional marketing opt-in unchecked by default), Cloudflare Turnstile + honeypot anti-spam (`TurnstileWidget`), `SlotAvailabilityPreview` (real-time 28-day IST capacity + `blocked_dates`), client `idempotencyKey` deduplication, and `BookingSuccess` (`.ics` download + WhatsApp prefill) / `ErrorRecovery`.

### 3-Role Studio Operations & ERP (`/admin/*`)
Protected by Supabase Auth, allowlist/staff verification (`staff_accounts`), and mandatory 2FA (`admin-otp` Email OTP or TOTP `aal2`) with 30-minute client / 35-minute server idle timeout:

| Role | Access Scope & Workspace |
| :--- | :--- |
| **`owner`** | Full Studio Control Center: **Overview** KPIs & 6-month charts, **Bookings** table & drag-and-drop Kanban (`New` → `Completed`/`Cancelled`/`Rejected`), **BookingDetails** with optimistic `version` locking, **QuoteLedgerPanel** (integer paise accounting `B = A - P + R - C`, versioned `QT-YYYY-XXXXX` quotes, append-only `RCP-YYYY-XXXXX` receipts, over-refund guards), **PrintableInvoiceModal**, **CalendarConflicts** (artist travel-buffer overlap check), **CmsManager** (`gallery-media` image upload + FAQ/offer management), **SiteSettings** (live tariffs, WhatsApp templates, artist roster), **StaffManagement** (invite/update/revoke staff), **Notifications** (Resend outbox + 1-click retry), **ReviewsModeration**, **Analytics** (`get_analytics_summary`), and **AuditLogs** (`get_system_health` strip + 13-table full JSON backup export). |
| **`draping_artist`** | Isolated **ArtistSchedule** (`/admin/artist-schedule`): sees only sessions assigned to their `team_artists` profile (`get_artist_assigned_sessions`), first-name client display only, `buildMapsSearchUrl` Google Maps fallback, 1-tap address copy, checklist toggles, and guided stage transitions (`Confirmed` → `En Route` → `Arrived` → `In Progress` → `Completed`) with completion confirmation modal. Zero access to unassigned PII or financials. |
| **`studio_artisan`** | Isolated **ArtisanQueue** (`/admin/artisan-queue`): sees only assigned saree serials (`LSD-YYYY-XXXX-S01` via `get_artisan_work_queue`), intake condition warning badges, rework notes, standalone workshop notes persistence, and `Start Work` → `Submit for Quality Check` transitions. Zero access to customer PII or billing. |

---

## System Architecture & Trust Boundaries

```mermaid
flowchart TB
  subgraph Client["Browser SPA (Vercel · React 19 + Vite 6 + PWA)"]
    PublicUI["Public Storefront & Booking Wizards<br/>(Zero direct bookings table writes)"]
    AdminUI["3-Role Studio Portal (/admin/*)<br/>(ProtectedRoute + 2FA Idle Guard)"]
  end

  subgraph Edge["Supabase Deno Edge Functions"]
    BookingSubmit["booking-submit (--no-verify-jwt)<br/>Validation · Honeypot · 64 KB cap · 8s timeout"]
    AdminOtp["admin-otp<br/>JWT + Session Check · HMAC OTP · Staff RBAC"]
    BookingNotify["booking-notify<br/>Owner/Service Auth · Rate-Limited Enquiry · Outbox"]
    ResendWebhook["resend-webhook<br/>Svix HMAC-SHA256 · 300s Window · 256 KB cap"]
  end

  subgraph DB["Supabase PostgreSQL 17 & Storage (ap-northeast-2)"]
    RPCs["SECURITY DEFINER RPCs<br/>create_booking_atomic · verify_admin_otp_atomic<br/>transition_booking_status · confirm_booking_atomic<br/>track_booking_status · get_shareable_booking_pass"]
    Tables["22 RLS-Protected Tables<br/>bookings · ledger · sessions · saree_items<br/>staff_accounts · admin_2fa_sessions · audit_logs"]
    Storage["Storage: gallery-media<br/>Public read · 5 MiB image-only · Owner write/delete"]
  end

  subgraph External["External Providers"]
    Turnstile["Cloudflare Turnstile<br/>(Fail-closed 503 on outage)"]
    Resend["Resend Email API<br/>(Non-blocking outbox + Svix webhooks)"]
    MapsGA["Google Maps · GA4 · Vercel Analytics"]
  end

  PublicUI -->|"HTTPS PostgREST GET / Public RPCs"| DB
  PublicUI -->|"POST + idempotencyKey"| BookingSubmit
  PublicUI -->|"POST general_enquiry"| BookingNotify
  PublicUI -.->|"Lazy / Iframe"| MapsGA
  AdminUI -->|"Authenticated JWT + 2FA"| Tables
  AdminUI -->|"POST OTP / Staff actions"| AdminOtp
  AdminUI -->|"POST status_update / retry"| BookingNotify

  BookingSubmit -->|"8s AbortController"| Turnstile
  BookingSubmit -->|"service_role RPC"| RPCs
  BookingSubmit -.->|"5s non-blocking"| BookingNotify
  AdminOtp -->|"service_role RPC + 2FA"| RPCs
  AdminOtp -->|"8s AbortController"| Resend
  BookingNotify -->|"8s AbortController"| Resend
  Resend -->|"Signed Svix Event"| ResendWebhook
  ResendWebhook -->|"Monotonic outbox update"| Tables
  RPCs --> Tables
```

---

## Tech Stack

| Layer | Technologies & Libraries |
| :--- | :--- |
| **Frontend & UI** | `react` `^19.0.0`, `react-dom` `^19.0.0`, `react-router-dom` `^7.1.0`, `tailwindcss` `^3.4.17`, `@tailwindcss/forms` `^0.5.10` |
| **Design System & Motion** | Self-hosted `@fontsource/playfair-display`, `@fontsource/plus-jakarta-sans`, `@fontsource/cormorant-garamond`, `@fontsource/manrope`, `@fontsource/red-hat-mono`; `gsap` `^3.15.1`, `lenis` `^1.3.30`, `three` `^0.187.0` |
| **Media & PWA** | `sharp` `^0.35.6` (`scripts/generate-avif.mjs`), `vite-plugin-pwa` `^2.0.0` (Workbox SW + `lakshy-media-cache`) |
| **Backend & Database** | Supabase PostgreSQL 17, `@supabase/supabase-js` `^2.120.0`, Row-Level Security (RLS), PL/pgSQL `SECURITY DEFINER` RPCs, Supabase Storage (`gallery-media`) |
| **Serverless & Integrations** | 4 Deno Edge Functions (`std@0.224.0`), Cloudflare Turnstile, Resend API + Svix HMAC-SHA256 webhooks |
| **Hosting, Telemetry & QA** | Vercel (`vercel.json` strict headers & SPA rewrites), `@vercel/analytics` `^2.0.1`, `@vercel/speed-insights` `^2.1.1`, `@playwright/test`, `@axe-core/playwright` |

---

## Repository Structure

```text
.
├── index.html                           # Entry HTML, AVIF hero preload, async Material Symbols, JSON-LD
├── package.json                         # Scripts: dev, prebuild, build, preview, optimize:images
├── tailwind.config.js                   # Plum (#632C43), Gold (#B79A68), Ivory (#F8F5EF) tokens & type scale
├── vite.config.js                       # Workbox PWA config & manualChunks (react, supabase, motion, three)
├── vercel.json                          # CSP, HSTS, COOP, X-Frame-Options: DENY, SPA rewrites
├── scripts/
│   ├── generate-avif.mjs                # Generates 480w/800w AVIF & WebP derivatives via sharp
│   └── generate-sitemap.mjs             # Prebuild script generating public/sitemap.xml (24 routes)
├── public/
│   ├── assets/images/                   # Responsive AVIF & WebP portfolio/editorial assets
│   ├── assets/logo/                     # Frameless transparent logo mark, full crest & OG banner
│   ├── manifest.json                    # PWA web manifest
│   ├── robots.txt                       # Crawler policy (blocks /admin/, /share/, /maintenance)
│   ├── sitemap.xml                      # Generated XML sitemap
│   ├── llms.txt                         # AI discovery summary
│   └── .well-known/                     # ard.json & agent-card.json
├── supabase/
│   ├── functions/
│   │   ├── _shared/security.ts          # CORS allowlist, payload caps, 8s timeout, PII-redacting logger
│   │   ├── booking-submit/index.ts      # Turnstile, honeypot, IST validation & create_booking_atomic
│   │   ├── admin-otp/index.ts           # 2FA OTP/TOTP verification, session ping/revoke & staff RBAC
│   │   ├── booking-notify/index.ts      # Resend email dispatch, general enquiry & outbox retry
│   │   └── resend-webhook/index.ts      # Svix HMAC-SHA256 verification, replay dedupe & delivery updates
│   └── migrations/                      # 21 chronological PostgreSQL migrations (20261201–20261212)
└── src/
    ├── App.jsx                          # Lazy routes, ProtectedRoute RBAC, ViewTransitionObserver, ErrorBoundary
    ├── main.jsx                         # Self-hosted @fontsource imports & deferred SW registration
    ├── index.css                        # Typography, Lenis smooth scroll, print & reduced-motion rules
    ├── components/
    │   ├── admin/                       # AdminAnalyticsCharts, BookingKanbanBoard, BridalSessionsPanel, CmsSiteContentTab, CommandPalette, CustomerHistoryPanel, PrintableInvoiceModal, QuoteLedgerPanel, SareeItemsPanel, ShortcutsModal
    │   ├── auth/                        # ProtectedRoute (2FA + role guard)
    │   ├── booking/                     # BookingCsatWidget, BookingSummarySidebar, SlotAvailabilityPreview
    │   ├── common/                      # AppErrorBoundary, BeforeAfterSlider, BoutiqueImage, Breadcrumb, ModalDialog, NetworkStatusBanner, SareeCategoryGrid, ScrollToTop, TurnstileWidget, ZariDivider
    │   ├── gallery/                     # LookDetailStudio (2.2x loupe), ShortlistDrawer
    │   ├── layout/                      # PublicLayout, AdminLayout
    │   ├── loaders/                     # FullScreenLoader, LoadingButton, PulseBadge, SkeletonLoader, TopProgressBar
    │   ├── motion/                      # AnimatedAccordion, HeroHotspots, HeroParallax, JourneyScrollytelling, PullToRefresh, SilkWaveCanvas, TiltCard, ZariConfetti
    │   ├── reviews/                     # ReviewsSection
    │   ├── seo/                         # JsonLd
    │   └── services/                    # PriceEstimator, TrousseauBuilder
    ├── context/                         # AdminAuthContext, BookingContext, ReviewsContext, ShortlistContext, SiteConfigContext, ToastContext
    ├── data/                            # bridalGuides.js, galleryItems.js
    ├── hooks/                           # useInfiniteScroll, usePageMeta, usePortfolioLookbook, useRevealOnScroll, useSimulatedHydration
    ├── lib/                             # analytics.js, auditLogger.js, csvExport.js, imageCompress.js, scrollLock.js, supabaseClient.js, validation.js, whatsappTemplates.js
    └── pages/
        ├── public/                      # About, BookingHelp, Contact, EnquiryResult, FAQ, Gallery, GalleryViewer, GuideArticle, GuidesHub, Home, LegalHub, Maintenance, NotFound, OccasionLanding, Offers, PartnerBrandKit, ServiceDetail, Services, ShareBookingPass, TrackBooking
        ├── booking/                     # PrePleatingStep1–4, DrapingStep1–4, DrapingForm, BookingSuccess, ErrorRecovery
        └── admin/                       # AdminLogin, ForgotPassword, SessionExpired, Overview, Analytics, Bookings, BookingDetails, ArchivedBookings, CalendarConflicts, ArtisanQueue, ArtistSchedule, Notifications, ReviewsModeration, CmsManager, StaffManagement, SiteSettings, AuditLogs, ProfileSettings
```

---

## Database Schema, RPCs & Edge Functions Reference

### 22 RLS-Protected Tables (`public` schema)
- **Core Booking & Scheduling:** `bookings`, `booking_sessions`, `booking_saree_items`, `blocked_dates`, `team_artists`
- **Financial Ledger:** `booking_quotes` (versioned `QT-YYYY-XXXXX`, immutable once `Sent`/`Accepted`), `booking_payments` (append-only `RCP-YYYY-XXXXX` receipts & refunds)
- **Auth, 2FA & Security:** `staff_accounts`, `admin_allowlist`, `admin_otp_codes`, `admin_2fa_sessions`, `admin_audit_logs` (append-only trigger), `booking_rate_limits`, `webhook_inbox_events`
- **CMS, Reviews & Telemetry:** `site_settings` (`id = 1`), `gallery_items`, `seasonal_offers`, `faq_items`, `reviews`, `booking_csat`, `notification_logs`, `site_events`

### Key `SECURITY DEFINER` RPCs (`SET search_path = 'public', 'pg_temp'`)
| RPC | Caller | Purpose |
| :--- | :--- | :--- |
| `create_booking_atomic` | `service_role` | Acquires `pg_advisory_xact_lock` on rate limits & sorted booking/session dates (`"One Slot, One Winner"`), checks `blocked_dates` & `daily_max_bookings`, inserts parent booking + child `booking_sessions` / `booking_saree_items` atomically. |
| `verify_admin_otp_atomic` | `service_role` | Row-locked (`FOR UPDATE`) 6-digit HMAC OTP verification with 3-attempt lockout (`15m`), eliminating TOCTOU brute-force races. |
| `transition_booking_status` | `authenticated` (Owner) | Enforces valid state-machine transitions, optimistic `version` check, timeline append, and `admin_audit_logs` entry. |
| `confirm_booking_atomic` | `authenticated` (Owner) | Acquires date/artist advisory locks, runs `check_session_conflicts`, requires explicit override reason on conflicts, and confirms booking + sessions atomically. |
| `has_verified_2fa` | `authenticated` | Verifies active, non-revoked `admin_2fa_sessions` row within the 35-minute idle window (for both Email OTP and `aal2` TOTP). |
| `track_booking_status` | `anon`, `authenticated` | Public lookup requiring booking `ref` + 8+ matching phone digits; returns status, balance, and saree item progress without leaking PII. |
| `get_shareable_booking_pass` | `anon`, `authenticated` | Returns sanitized schedule & session summary for `/share/:ref` (masks phone, email, street address, and billing). |
| `prune_expired_security_records` | `service_role` | Purges expired `booking_rate_limits` (>7d), `admin_otp_codes` (>7d), `admin_2fa_sessions` (>30d), and `webhook_inbox_events` (>30d). |

### Edge Functions (`supabase/functions/`)
| Function | Auth Requirement | Payload Cap | External Dependencies | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `booking-submit` | Public (`--no-verify-jwt`) + Turnstile + Honeypot | `64 KB` | Cloudflare Turnstile (`siteverify`), `create_booking_atomic`, `booking-notify` | Must be deployed with `--no-verify-jwt`; fails closed (`503`) if Turnstile times out. |
| `admin-otp` | Supabase Auth `Bearer` JWT + `staff_accounts` / `admin_allowlist` | `64 KB` | Resend API (`8s` timeout), `verify_admin_otp_atomic` | Handles `status`, `ping`, `send`, `verify`, `totp_verified`, `revoke`, `list_active_sessions`, `revoke_session_id`, and owner staff lifecycle actions. |
| `booking-notify` | `service_role` or verified 2FA `owner` JWT (public `general_enquiry` w/ IP rate limit `5/15m`) | `64 KB` | Resend API (`8s` timeout) | Persists delivery attempts to `notification_logs` outbox and supports owner 1-click retry (max 3 attempts). |
| `resend-webhook` | Svix HMAC-SHA256 (`svix-id`, `svix-timestamp`, `svix-signature`, `±300s`) | `256 KB` | Resend Webhook (`RESEND_WEBHOOK_SECRET`) | Deduplicates on `webhook_inbox_events.svix_id` and enforces monotonic status updates (`sent` → `delivered`/`bounced`). |

---

## Local Development & Environment Configuration

### Prerequisites
- **Node.js** `20+` (Vercel project configured for `26.x`) and **npm**
- **Supabase CLI** (`npx supabase`)

### Installation & Scripts
```bash
# 1. Install dependencies
npm install

# 2. Start local Vite development server
npm run dev

# 3. Generate 480w/800w AVIF & WebP derivatives from public/assets/images/
npm run optimize:images

# 4. Generate sitemap.xml (runs automatically via prebuild) and build dist/
npm run build

# 5. Preview the production bundle locally
npm run preview
```

### Environment Variables

#### Frontend (`.env` / Vercel Environment Variables)
| Variable | Required | Example Placeholder | Purpose |
| :--- | :--- | :--- | :--- |
| `VITE_SUPABASE_URL` | Yes | `https://your-project-ref.supabase.co` | Supabase project REST & Auth URL |
| `VITE_SUPABASE_ANON_KEY` | Yes | `your-supabase-anon-publishable-key` | Public anonymous PostgREST/Auth key |
| `VITE_GA_MEASUREMENT_ID` | Optional | `G-XXXXXXXXXX` | Lazy-loaded Google Analytics 4 measurement ID |
| `VITE_TURNSTILE_SITE_KEY` | Optional | `0x4AAAAAAAxxxxxxxxxxxxxxxx` | Cloudflare Turnstile site key for booking Step 4 |

#### Supabase Edge Function Secrets (`supabase secrets set`)
| Secret | Used By | Example Placeholder | Purpose |
| :--- | :--- | :--- | :--- |
| `SUPABASE_URL` | All 4 functions | `https://your-project-ref.supabase.co` | Auto-injected in Supabase hosted runtime |
| `SUPABASE_SERVICE_ROLE_KEY` | All 4 functions | `your-supabase-service-role-key` | Privileged RPC & outbox writes (server-side only) |
| `RESEND_API_KEY` | `admin-otp`, `booking-notify` | `re_xxxxxxxxxxxxxxxxxxxxxxxxx` | Transactional email & 2FA OTP dispatch |
| `RESEND_FROM_EMAIL` | `admin-otp`, `booking-notify` | `Lakshy Saree Draping <bookings@yourdomain.com>` | Verified sender identity |
| `RESEND_WEBHOOK_SECRET` | `resend-webhook` | `whsec_xxxxxxxxxxxxxxxxxxxxxxxxx` | Svix HMAC-SHA256 webhook verification secret |
| `TURNSTILE_SECRET_KEY` | `booking-submit` | `0x4AAAAAAAxxxxxxxxxxxxxxxx` | Server-side Turnstile verification (fail-closed) |
| `OTP_PEPPER` | `admin-otp` | `your-random-hex-pepper` | Optional HMAC pepper for 6-digit OTP hashes |
| `OWNER_ALERT_EMAIL` | `admin-otp`, `booking-notify` | `owner@yourdomain.com` | Destination for owner booking alerts & OTPs |
| `ALLOWED_ORIGINS` | All 4 functions | `https://lakshysareedraping.vercel.app` | Comma-separated extra CORS origins |

---

## Database Migrations & Edge Function Deployment

```bash
# Check local vs. remote migration alignment
npx supabase migration list --remote=<your-project-ref>

# Preview pending migrations
npx supabase db push --remote=<your-project-ref> --dry-run

# Apply pending migrations to remote PostgreSQL
npx supabase db push --remote=<your-project-ref>

# Deploy all 4 Edge Functions (note --no-verify-jwt on booking-submit)
npx supabase functions deploy booking-submit --no-verify-jwt
npx supabase functions deploy admin-otp
npx supabase functions deploy booking-notify
npx supabase functions deploy resend-webhook
```

### Operational Maintenance
- **Transient Security Cleanup:** Run `SELECT public.prune_expired_security_records();` periodically via `service_role` to purge expired OTP challenges (>7d), rate-limit records (>7d), stale 2FA sessions (>30d), and webhook inbox receipts (>30d).
- **Database Snapshot Export:** Signed-in owners can download a 13-table JSON backup snapshot anytime from `/admin/audit-logs` (**Download Full DB Backup (JSON)**).

---

## Security, Accessibility & Quality Standards

- **Row-Level Security & Least Privilege:** RLS is enabled on all `22` `public` tables and `storage.objects`. Direct `anon` `INSERT`/`UPDATE`/`DELETE` on `bookings` is revoked (`booking-submit` → `create_booking_atomic` is the single intake path).
- **Dual-Factor Admin Session Security:** Mandatory Email OTP (`3` attempt lockout, `60s` resend cooldown) or TOTP `aal2` backed by `admin_2fa_sessions`, with 30-minute client / 35-minute server idle timeout and global session revocation.
- **Concurrency & Financial Ledger Integrity:** Advisory transaction locks prevent final-slot double bookings (`"One Slot, One Winner"`); `booking_quotes` and `booking_payments` use integer-paise arithmetic (`B = A - P + R - C`), sequential receipt/quote numbers, and trigger-enforced over-refund & immutability guards.
- **HTTP Hardening & Secret Hygiene:** Strict `Content-Security-Policy` (`frame-ancestors 'none'`, `object-src 'none'`), `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy` in `vercel.json`, with `0` production sourcemaps and PII-redacting Edge logs (`logStructuredError`).
- **Accessibility & Performance:** Verified with `@axe-core/playwright` (`0` WCAG 2.2 AA critical/serious violations), `0 px` horizontal overflow (`320px`–`1440px` + `200%` zoom reflow), self-hosted `@fontsource` fonts, and responsive AVIF/WebP `<picture>` delivery.
- **Privacy by Design:** Unbundled marketing consent (`mktConsent` unchecked by default), zero PII in `track_public_event` telemetry, PII-masked `/share/:ref` pass, and append-only `admin_audit_logs` aligned with India DPDP Act 2023 data-minimization principles.
