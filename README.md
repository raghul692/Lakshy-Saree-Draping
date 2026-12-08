# Lakshy Saree Draping

> **Bespoke Indian Saree Pre-Pleating, Bridal Saree Draping & Event Styling Platform**
> Led by **Saree Drapist Mrs. Poonguzhali** — a request-based luxury bridal storefront paired with a 2FA-protected operations & analytics admin portal.
>
> **Live Production:** [https://lakshysareedraping.vercel.app](https://lakshysareedraping.vercel.app)

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Key Features](#key-features)
3. [Tech Stack & Architecture](#tech-stack--architecture)
4. [Design System & Typography](#design-system--typography)
5. [Project Structure](#project-structure)
6. [Complete Route Inventory](#complete-route-inventory)
7. [Supabase Backend, RLS & Edge Functions](#supabase-backend-rls--edge-functions)
8. [Local Development, Scripts & Deployment](#local-development-scripts--deployment)

---

## Project Overview

**Lakshy Saree Draping** separates **public customer discovery & booking requests** (`PublicLayout`) from **internal studio operations** (`AdminLayout` behind Supabase Auth + 2FA):

- **Public Storefront:** Editorial landing page with vibrant red & gold Kanjeevaram bridal showcase, interactive craft hotspot pins, desktop-pinned GSAP scrollytelling, procedural Three.js silk-and-zari wave, filterable Lookbook Gallery with `2.2×` magnifier loupe & shareable wishlist, Interactive Price Estimator, Bridal Trousseau Bundle Builder, real-time 28-day slot availability preview, occasion SEO landing pages, bridal care guides, MUA/partner brand kit, read-only shareable bridal pass (`/share/:ref`), and two 4-step booking wizards.
- **Admin Control Center:** Two-step 2FA sign-in (Email OTP or TOTP Authenticator), Operations Overview with 6-month charts & peak-season heatmap, Table & Drag-and-Drop Kanban booking pipeline, Revenue & Season Analytics (`/admin/analytics`), Booking Inspector with artist assignment, conflict detection & printable quotes/invoices, Calendar & Date Blocks, CMS Media Dropzone & Drag-Reorder, Reviews Moderation, Audit Logs, `Ctrl/Cmd+K` Command Palette, and `?` Keyboard Shortcuts modal.

Because this is a **request-based boutique service**, submitting any booking generates a tracked `LSD-2026-XXXX` request (`New`) reviewed personally by Mrs. Poonguzhali for Muhurtham timing, venue logistics, and turnaround feasibility.

---

## Key Features

### Customer Experience & Conversion
- **Interactive Motion & 3D:**
  - **Lenis Smooth Scroll + Antique Gold Zari Progress Bar** scoped strictly to `PublicLayout` (auto-pauses when modals/drawers open; respects `prefers-reduced-motion`).
  - **Hero Saree Craft Hotspot Pins** (`Zero-Damage Micro-Pinning`, `Calibrated 6-Pleat Fold`, `Waist & Pallu Contour`) with direct **Book This Style →** CTAs.
  - **Desktop-Pinned `45 min → 3 min` GSAP Scrollytelling** (`gsap.matchMedia()` for `>= 768px`, stacked cards on mobile).
  - **Procedural Three.js `SilkWaveCanvas`** with `WebGLErrorBoundary`, `webglcontextlost` CSS fallback, and `IntersectionObserver` off-screen pause.
  - **Gold-Rimmed `2.2×` Magnifier Loupe** inside `LookDetailStudio` Quick-View.
- **Conversion & Planning Tools:**
  - **Interactive Price Estimator** & **Bridal Trousseau Bundle Builder** with automatic `5+` / `10+` saree tier discounts.
  - **Real-Time Slot Availability Preview** (`get_public_slot_availability` RPC showing Available, Filling Fast, and Blocked dates).
  - **Shareable Shortlist** (`/gallery?shortlist=...`) & **Read-Only Bridal Schedule Pass** (`/share/:ref` via zero-PII `get_shareable_booking_pass` RPC).
  - **Manual Swipe + Prev/Next Client Reviews Carousel** & **1-Tap CSAT Feedback Widget**.
- **Resilience & SEO:**
  - Global `AppErrorBoundary`, offline/low-signal `NetworkStatusBanner`, branded `/404` smart recovery, `/maintenance` waitlist screen, unified Legal Hub (`/legal/privacy-policy`, `/legal/terms-conditions`, `/legal/cancellation-policy`), automated `sitemap.xml` (24 routes), `robots.txt`, and `llms.txt` / `.well-known/ard.json`.

### Admin Operations
- **Table & Drag-and-Drop Kanban Pipeline** (`New` → `Contacted` → `Confirmed` → `Pre-Pleating` → `Ready for Pickup` → `Completed`).
- **Revenue & Muhurtham Season Analytics** (`/admin/analytics`) with date-range filters, `tabular-nums` KPIs, CSV export, and printable summaries.
- **Team / Artist Roster & Same-Date Conflict Detection** in `SiteSettings`, `BookingDetails`, and `CalendarConflicts`.
- **Direct CMS Drag-and-Drop Image Upload** with client-side WebP compression (`imageCompress.js`) and drag-to-reorder persistence.

---

## Tech Stack & Architecture

- **Frontend:** React 19, Vite 6, React Router 7, Tailwind CSS 3 (`@tailwindcss/forms`)
- **Typography (Self-Hosted):** `@fontsource/cormorant-garamond`, `@fontsource/manrope`, `@fontsource/red-hat-mono` + async `Material Symbols Outlined`
- **Motion & 3D:** `lenis`, `gsap` (`ScrollTrigger`), `three` (isolated in `vendor-three` & `vendor-motion` chunks via `vite.config.js`)
- **Backend & Auth:** `@supabase/supabase-js` (Postgres, RLS, `SECURITY DEFINER` RPCs, Storage `gallery-media`, Deno Edge Functions)
- **Media & PWA:** `sharp` AVIF + WebP responsive `<picture>` pipeline (`scripts/generate-avif.mjs`), `vite-plugin-pwa` (Workbox service worker)
- **Hosting & Telemetry:** Vercel (`vercel.json` CSP, HSTS, COOP, `X-Frame-Options: DENY`), `@vercel/analytics`, `@vercel/speed-insights`

---

## Design System & Typography

| Token | Hex | Usage |
| :--- | :--- | :--- |
| `primary` | `#632C43` | Deep plum-burgundy primary CTAs, active tabs, brand wordmark |
| `secondary` | `#81445B` | Hover states and secondary burgundy accents |
| `plum-deep` | `#380820` | Guarantee band, pass header, footer ground |
| `antique-gold` | `#B79A68` | Hairline borders, zari accents, hotspot pins, loupe rim |
| `antique-gold-text` | `#5C4520` | Accessible uppercase section eyebrows and labels |
| `background` | `#F8F5EF` | Warm ivory silk page ground |
| `surface` | `#FFFEFA` | Elevated card, header, and form surfaces |
| `on-surface` / `on-surface-muted` | `#292522` / `#57514A` | Editorial charcoal body copy (`450` weight) & muted metadata |
| `success` / `warning` / `error` / `info` | `#2E6B4E` / `#8F6014` / `#9E2A2B` / `#3D5A73` | WhatsApp CTAs, overlap alerts, form validation, status badges |

---

## Project Structure

```text
.
├── index.html                                # Entry HTML, AVIF hero preload & OG/Twitter meta
├── package.json                              # Scripts: dev, prebuild, build, preview, optimize:images
├── tailwind.config.js                        # Theme tokens, typography scale & motion curves
├── vite.config.js                            # PWA Workbox config & vendor-react/supabase/motion/three chunks
├── vercel.json                               # Security headers (CSP, HSTS, X-Frame-Options) & SPA rewrites
├── scripts/
│   ├── generate-avif.mjs                     # Converts public/assets/images/*.webp -> .avif via sharp
│   └── generate-sitemap.mjs                  # Prebuild generator for public/sitemap.xml (24 routes)
├── public/
│   ├── assets/images/                        # Responsive AVIF & WebP portfolio/editorial images
│   ├── assets/logo/                          # Brand mark, full crest & OG banner
│   ├── manifest.json                         # PWA manifest
│   ├── robots.txt                            # Crawler rules (disallows /admin/, /share/, /maintenance)
│   ├── sitemap.xml                           # Auto-generated XML sitemap
│   ├── llms.txt                              # AI discovery summary
│   └── .well-known/                          # ard.json & agent-card.json
├── supabase/
│   └── functions/
│       ├── booking-submit/index.ts           # Turnstile, honeypot, rate-limit & blocked_dates booking intake
│       ├── booking-notify/index.ts           # Resend transactional emails (HTML-escaped & auth-guarded)
│       └── admin-otp/index.ts                # 2FA Email OTP & TOTP AAL2 session verification
├── supabase_*.sql                            # Idempotent schema, RLS hardening, team artists & share pass SQL
└── src/
    ├── App.jsx                               # AppErrorBoundary, ViewTransitionObserver & lazy routes
    ├── main.jsx                              # Self-hosted @fontsource imports & SW registration
    ├── index.css                             # Lenis rules, view-transition crossfades, print & a11y styles
    ├── components/
    │   ├── admin/                            # Analytics charts, Kanban, CommandPalette, ShortcutsModal, Invoice
    │   ├── auth/                             # ProtectedRoute (2FA gate)
    │   ├── booking/                          # SlotAvailabilityPreview, BookingSummarySidebar, BookingCsatWidget
    │   ├── common/                           # AppErrorBoundary, BoutiqueImage, NetworkStatusBanner, TurnstileWidget, BeforeAfterSlider
    │   ├── gallery/                          # LookDetailStudio (2.2x Loupe), ShortlistDrawer
    │   ├── layout/                           # PublicLayout (Lenis + Zari bar), AdminLayout (Cmd+K + ? shortcuts)
    │   ├── loaders/                          # FullScreenLoader, LoadingButton, PulseBadge, SkeletonLoader, TopProgressBar
    │   ├── motion/                           # HeroParallax, HeroHotspots, JourneyScrollytelling, SilkWaveCanvas, TiltCard, PullToRefresh
    │   └── services/                         # PriceEstimator, TrousseauBuilder
    ├── context/                              # AdminAuthContext, BookingContext, ReviewsContext, ShortlistContext, SiteConfigContext, ToastContext
    ├── data/                                 # galleryItems.js, bridalGuides.js
    ├── hooks/                                # useInfiniteScroll, usePageMeta, usePortfolioLookbook, useRevealOnScroll
    ├── lib/                                  # analytics.js, auditLogger.js, csvExport.js, imageCompress.js, supabaseClient.js, whatsappTemplates.js
    └── pages/
        ├── public/                           # Home, Services, Gallery, OccasionLanding, GuidesHub/Article, PartnerBrandKit, ShareBookingPass, LegalHub, Maintenance, TrackBooking, Contact, FAQ, About, Offers, NotFound
        ├── booking/                          # PrePleatingStep1-4, DrapingStep1-4, DrapingForm, BookingSuccess, ErrorRecovery
        └── admin/                            # AdminLogin, Overview, Analytics, Bookings, BookingDetails, CalendarConflicts, CmsManager, ReviewsModeration, Notifications, SiteSettings, AuditLogs, ArchivedBookings, ProfileSettings
```

---

## Complete Route Inventory

### Public, SEO & Booking Routes
- `/` — Editorial Home (Bright Red Hero + Hotspots, Procedural 3D Silk Wave, Pinned Scrollytelling, Before/After Slider, Manual Reviews Carousel)
- `/services`, `/services/pre-pleating`, `/services/bridal-draping`, `/services/wedding-event-draping` — Services, Price Estimator, Trousseau Builder & 28-Day Slot Preview
- `/occasions/bridal-muhurtham`, `/occasions/reception-styling`, `/occasions/bridesmaid-group-draping` — Occasion SEO Landing Pages
- `/gallery`, `/gallery/viewer` — Curated Lookbook (`?look=`, `?shortlist=`, `2.2×` Loupe)
- `/guides`, `/guides/:slug` — Bridal Saree Care & Styling Guides Hub
- `/partners` (`/brand`) — Wedding Planner & MUA Partner Brand Kit
- `/booking/pre-pleating/step-1`..`4` & `/booking/draping/step-1`..`4` (`/booking/draping`) — Multi-step Booking Wizards
- `/booking/success`, `/booking/error-recovery`, `/track-booking`, `/share/:ref` — Confirmation, Live Tracker & Zero-PII Shareable Bridal Pass
- `/offers`, `/about`, `/contact`, `/enquiry-result`, `/faq`, `/booking-help`, `/maintenance`
- `/legal/privacy-policy`, `/legal/terms-conditions`, `/legal/cancellation-policy` (plus `/privacy-policy` & `/terms` redirects)
- `/404` & `*` — Branded Smart Recovery 404 Page

### Admin Control Center (`/admin/*`, protected by 2FA)
- `/admin/login`, `/admin/forgot-password`, `/admin/session-expired`
- `/admin/overview`, `/admin/analytics`, `/admin/bookings`, `/admin/booking-details`, `/admin/archived-bookings`
- `/admin/calendar-conflicts`, `/admin/cms`, `/admin/reviews`, `/admin/notifications`, `/admin/settings`, `/admin/audit-logs`, `/admin/account`

---

## Supabase Backend, RLS & Edge Functions

- **Security & RLS:**
  - `public.is_admin_user()` restricts privileged reads/writes on `bookings`, `gallery_items`, `seasonal_offers`, `team_artists`, and `gallery-media` storage to emails in `public.admin_allowlist`.
  - Public status & schedule lookups use `SECURITY DEFINER` RPCs (`track_booking_status`, `get_public_slot_availability`, `get_shareable_booking_pass`) so zero customer PII is exposed to `anon`.
- **Edge Functions (`supabase/functions/`):**
  - `booking-submit`: Validates payload, honeypot, optional Cloudflare Turnstile (`TURNSTILE_SECRET_KEY`), IP rate limit (`booking_rate_limits`), and `blocked_dates` (`block_date`).
  - `booking-notify`: Sends HTML-escaped transactional emails via Resend (`RESEND_API_KEY`) for verified `new_booking` records and admin-authenticated `status_update` events.
  - `admin-otp`: Manages Email OTP & enforces `aal === 'aal2'` before persisting `admin_2fa_sessions` on `totp_verified`.

---

## Local Development, Scripts & Deployment

### Environment Variables (`.env`)
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
# Optional: enables visible/managed Cloudflare Turnstile on Step 4
VITE_TURNSTILE_SITE_KEY=
```

### Commands
```bash
# Install dependencies
npm install

# Start local dev server
npm run dev

# Generate AVIF images from WebP assets
npm run optimize:images

# Generate sitemap.xml (via prebuild) & create production bundle
npm run build

# Preview production build locally
npm run preview

# Deploy Supabase Edge Functions
npx supabase functions deploy booking-submit booking-notify admin-otp
```
