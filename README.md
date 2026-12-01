# Lakshy Saree Draping

> **Bespoke Indian Saree Pre-Pleating, Bridal Saree Draping & Event Styling Platform**
> Led by **Saree Drapist Mrs. Poonguzhali** — a request-based customer booking experience paired with a mobile-first operations admin portal.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Services & Booking Model](#services--booking-model)
3. [Tech Stack & Architecture](#tech-stack--architecture)
4. [Design System, Palette & Typography](#design-system-palette--typography)
5. [Project Structure & Assets](#project-structure--assets)
6. [Complete Screen Inventory](#complete-screen-inventory)
7. [Interactive JavaScript Flows](#interactive-javascript-flows)
8. [Booking Reference & Operational Status Model](#booking-reference--operational-status-model)
9. [Running Locally](#running-locally)
10. [Business & Demo Data Notes](#business--demo-data-notes)

---

## Project Overview

**Lakshy Saree Draping** is a static multi-screen web application refactored into a clean, production-grade folder architecture. The platform separates **public customer discovery & booking requests** (`index.html`, `pages/`) from **internal owner operations** (`admin/`):

- **Public Experience:** Editorial landing page, service catalog & detail pages, gallery & interactive image viewer, FAQs, offers, contact form with embedded map (`12.3727, 79.2715`), legal policies, and two dedicated multi-step booking journeys (**Saree Pre-Pleating** and **Bridal & Event Draping**).
- **Admin Operations Portal:** Owner sign-in, password recovery, operations overview dashboard, searchable/filterable/sortable booking management, booking detail inspection with independent payment tracking and audit timeline, calendar conflict review, email/WhatsApp notification activity log, archived record restoration, and profile settings.

Because this is a **request-based booking** service, submitting any form generates a booking request (`Request Received / Awaiting Review`) rather than an instant e-commerce checkout; availability is verified manually by the owner before confirmation.

---

## Services & Booking Model

| Service | Journey | Details Observed in Codebase |
| :--- | :--- | :--- |
| **Saree Pre-Pleating** | Pre-Pleating ([pages/booking/pre-pleating-step1.html](pages/booking/pre-pleating-step1.html)–`4`) | Custom pleat width, pallu folding, and box-folding; Standard (`24–48 hours`) and Express (`same-day / 12-hour` with surcharge) turnaround; handover via customer drop-off/collection or customer-arranged Porter/courier. |
| **Bridal Saree Draping** | Bridal & Event ([pages/booking/draping-form.html](pages/booking/draping-form.html) or `draping-step1`–`4`) | Dedicated on-site bridal saree draping timed around Muhurtham, wedding ceremonies, and bridal portraits; supports multiple event sessions. |
| **Event / Wedding Guest Draping** | Bridal & Event (`draping-form` or `draping-step1`–`4`) | Group or individual on-site draping for bridesmaids, wedding guests, and reception ceremonies. |
| **Family Function Draping** | Bridal & Event (`draping-step1`–`4`) | Saree styling for engagements, receptions, naming ceremonies, and family celebrations. |
| **Bulk Saree Pre-Pleating** | Pre-Pleating (`pre-pleating-step1`–`4`) | Multi-saree pre-pleating for bridal trousseaus and family weddings; custom terms confirmed upon enquiry. |
| **Saree Box Folding** | General Enquiry ([pages/contact.html](pages/contact.html)) | Compact crease-controlled box folding for travel/storage (optional add-on service). |

---

## Tech Stack & Architecture

- **Markup:** Static semantic HTML5 organized into `index.html`, `pages/`, and `admin/`
- **Styling:** Tailwind CSS Play CDN (`https://cdn.tailwindcss.com`) with shared [assets/js/tailwind-config.js](assets/js/tailwind-config.js) and [assets/css/main.css](assets/css/main.css)
- **Typography:** Google Fonts (`Cormorant Garamond`, `Manrope`, `Red Hat Mono`) & `Material Symbols Outlined`
- **Interactivity & State:** Shared [assets/js/app.js](assets/js/app.js) (`LSDStore` via `localStorage`) + per-page vanilla JavaScript for multi-step forms, validation, filtering, sorting, modals, dynamic session/saree rows, and gallery lightbox switching
- **Local Assets:** All photographic and brand visuals stored locally in `assets/images/` (zero build step or bundler required)

---

## Design System, Palette & Typography

Defined in [lakshy_saree_draping_design_system.md](lakshy_saree_draping_design_system.md) and shared via [assets/js/tailwind-config.js](assets/js/tailwind-config.js):

### Color Tokens

| Token | Hex | Usage |
| :--- | :--- | :--- |
| `primary` | `#632C43` | Deep plum-burgundy primary CTAs, active tabs, brand headings |
| `secondary` | `#81445B` | Hover states and secondary burgundy accents |
| `antique-gold` | `#B79A68` | Fine 1px hairlines, subtle borders, editorial accents |
| `antique-gold-text` | `#6E552A` | Accessible uppercase section eyebrows and labels |
| `background` | `#F8F5EF` | Warm ivory silk page ground |
| `surface` | `#FFFEFA` | Elevated card, header, and form surfaces |
| `surface-container` | `#F3F0EA` | Footer, table headers, and secondary containers |
| `surface-container-high` | `#EAE4DA` | Completed pills and higher-contrast neutral containers |
| `on-surface` | `#292522` | Primary editorial charcoal body text |
| `on-surface-muted` | `#6B655E` | Captions, helper text, and secondary metadata |
| `outline` / `outline-strong` | `#E8E0D6` / `#C9C6C1` | Crisp 1px card hairlines and form input borders |
| `success` / `success-container` | `#2E6B4E` / `#E6F2EC` | WhatsApp CTAs, delivered/confirmed badges |
| `warning` / `warning-container` | `#8F6014` / `#FBF3E2` | Calendar overlap alerts and awaiting advance states |
| `error` / `error-container` | `#9E2A2B` / `#FBEAEA` | Form validation errors, failed deliveries, cancelled states |
| `info` / `info-container` | `#3D5A73` / `#EBF1F6` | Contacted status, `wa.me` link-opened states |

### Typography Scale

- **Display & Headlines:** `"Cormorant Garamond"` (`display-lg` 56px, `display-md` 40px, `headline-lg` 32px, `headline-md` 24px, with mobile counterparts `display-lg-mobile` 32px and `display-md-mobile` 28px)
- **UI & Body Copy:** `"Manrope"` (`headline-sm` 18px, `title-md` 16px, `body-lg` 16px, `body-md` 14px, `body-sm` 12px, `label-lg`/`md`/`sm`)
- **Monospace Metadata:** `"Red Hat Mono"` (`mono-md` 13px for booking references like `LSD-2026-0109`, dates, phone numbers, and map coordinates)

---

## Project Structure & Assets

```text
.
├── index.html                                  # Main Home Page
├── README.md                                   # Project documentation
├── lakshy_saree_draping_design_system.md       # Design tokens, typography & voice guidelines
├── assets/
│   ├── css/
│   │   └── main.css                            # Shared custom styles
│   ├── js/
│   │   ├── tailwind-config.js                  # Shared Tailwind theme configuration
│   │   └── app.js                              # Shared UI & localStorage booking store (LSDStore)
│   └── images/
│       ├── about-silk-zari-folds.jpg           # About page craft & silk zari macro photo
│       ├── brand-crest.svg                     # Custom SVG brand crest favicon
│       ├── bridal-kanjeevaram-pallu.jpg        # Bridal Kanjeevaram pallu & jewellery photo
│       ├── hero-kanjeevaram-drape.jpg          # Home hero plum & gold Kanjeevaram drape
│       ├── pre-pleating-box-folded.jpg         # Pre-pleated & box-folded silk sarees
│       ├── traditional-temple-drape.jpg        # Traditional South Indian temple border drape
│       └── wedding-guest-silk-collection.jpg   # Royal blue & gold wedding silk collection
├── pages/
│   ├── services.html                           # Full service catalog
│   ├── about.html                              # About Us & craftsmanship
│   ├── gallery.html                            # Filterable portfolio gallery
│   ├── gallery-viewer.html                     # Interactive gallery lightbox viewer
│   ├── offers.html                             # Seasonal & occasion offers
│   ├── contact.html                            # Contact details, map & general enquiry form
│   ├── enquiry-result.html                     # General enquiry submission result
│   ├── faq.html                                # Frequently Asked Questions
│   ├── booking-help.html                       # Booking request guidance
│   ├── 404.html                                # Branded 404 recovery page
│   ├── services/
│   │   ├── pre-pleating.html                   # Service detail: Saree Pre-Pleating
│   │   ├── bridal-draping.html                 # Service detail: Bridal Saree Draping
│   │   └── wedding-event-draping.html          # Service detail: Wedding & Event Draping
│   ├── booking/
│   │   ├── pre-pleating-step1.html             # Pre-Pleating Step 1: Customer Details
│   │   ├── pre-pleating-step2.html             # Pre-Pleating Step 2: Saree Details
│   │   ├── pre-pleating-step3.html             # Pre-Pleating Step 3: Schedule & Handover
│   │   ├── pre-pleating-step4.html             # Pre-Pleating Step 4: Review & Submit
│   │   ├── draping-form.html                   # All-in-one 5-step Bridal & Event Draping form
│   │   ├── draping-step1.html                  # Draping Step 1: Customer Details
│   │   ├── draping-step2.html                  # Draping Step 2: Event Information
│   │   ├── draping-step3.html                  # Draping Step 3: Venue & Sessions
│   │   ├── draping-step4.html                  # Draping Step 4: Review & Submit
│   │   ├── success.html                        # Booking Request Received & WhatsApp summary
│   │   └── error-recovery.html                 # Booking submission error recovery
│   └── legal/
│       ├── privacy-policy.html                 # Privacy Policy
│       └── terms-conditions.html               # Terms & Conditions / Booking Policy
└── admin/
    ├── login.html                              # Admin Sign In
    ├── forgot-password.html                    # Admin Forgot & Reset Password
    ├── session-expired.html                    # Admin Session Expired / Access Denied
    ├── overview.html                           # Admin Operations Overview
    ├── bookings.html                           # Booking Management (filter, search, sort)
    ├── booking-details.html                    # Booking Inspector, Payment & Audit Timeline
    ├── booking-update-result.html              # Booking Update Result states
    ├── archived-bookings.html                  # Archived Records & Restore modal
    ├── calendar-conflicts.html                 # Calendar & Conflict Review
    ├── notifications.html                      # Notification Activity Log (Resend & wa.me)
    ├── notification-details.html               # Notification Delivery Details
    └── profile-settings.html                   # Admin Profile & Account Settings
```

---

## Complete Screen Inventory

### Public Website, Service Catalog & Support

| Screen | File | Primary Purpose |
| :--- | :--- | :--- |
| Home Page | [index.html](index.html) | Hero, trust pillars, service overview cards, 4-step How It Works, portfolio preview, customer reviews, FAQ accordion & footer |
| Services | [pages/services.html](pages/services.html) | Full catalog covering Pre-Pleating, Bridal Draping, Wedding Guest Draping, Family Function Draping, Bulk Pre-Pleating & Box Folding |
| Service Details | [pages/services/pre-pleating.html](pages/services/pre-pleating.html), [pages/services/bridal-draping.html](pages/services/bridal-draping.html), [pages/services/wedding-event-draping.html](pages/services/wedding-event-draping.html) | Dedicated detail pages for each core service |
| About Us | [pages/about.html](pages/about.html) | Brand story, craftsmanship ethos, and saree handling approach |
| Gallery & Viewer | [pages/gallery.html](pages/gallery.html), [pages/gallery-viewer.html](pages/gallery-viewer.html) | Category-filterable portfolio + interactive lightbox viewer (`?item=0..3`) |
| Contact & Result | [pages/contact.html](pages/contact.html), [pages/enquiry-result.html](pages/enquiry-result.html) | Phone/WhatsApp (`8946092718`), working hours (`9:00 AM – 6:00 PM IST`), embedded map (`12.3727, 79.2715`), and General Enquiry form |
| Support & Legal | [pages/faq.html](pages/faq.html), [pages/booking-help.html](pages/booking-help.html), [pages/offers.html](pages/offers.html), [pages/404.html](pages/404.html), [pages/legal/privacy-policy.html](pages/legal/privacy-policy.html), [pages/legal/terms-conditions.html](pages/legal/terms-conditions.html) | Filterable FAQs, booking help, seasonal offers, 404 recovery & policies |

### Booking Request Journeys

| Journey | Files | Primary Purpose |
| :--- | :--- | :--- |
| Pre-Pleating (4-Step) | [pages/booking/pre-pleating-step1.html](pages/booking/pre-pleating-step1.html) → [pages/booking/pre-pleating-step2.html](pages/booking/pre-pleating-step2.html) → [pages/booking/pre-pleating-step3.html](pages/booking/pre-pleating-step3.html) → [pages/booking/pre-pleating-step4.html](pages/booking/pre-pleating-step4.html) | Customer details, dynamic saree fabric groups, handover scheduling & live review/submit |
| Bridal & Event (All-in-One) | [pages/booking/draping-form.html](pages/booking/draping-form.html) | Single-page 5-step wizard (`goDrapeStep(1..5)`, `addSession()`) |
| Bridal & Event (4-Step) | [pages/booking/draping-step1.html](pages/booking/draping-step1.html) → [pages/booking/draping-step2.html](pages/booking/draping-step2.html) → [pages/booking/draping-step3.html](pages/booking/draping-step3.html) → [pages/booking/draping-step4.html](pages/booking/draping-step4.html) | Customer details, event timing, multi-session venue cards & live review/submit |
| Confirmation & Recovery | [pages/booking/success.html](pages/booking/success.html), [pages/booking/error-recovery.html](pages/booking/error-recovery.html) | Displays generated `LSD-2026-XXXX` ID, pre-filled WhatsApp summary link & error recovery |

### Admin Operations Portal

| Screen | File | Primary Purpose |
| :--- | :--- | :--- |
| Auth & Session | [admin/login.html](admin/login.html), [admin/forgot-password.html](admin/forgot-password.html), [admin/session-expired.html](admin/session-expired.html) | Owner sign-in, password recovery tabs & session guard |
| Dashboard & Bookings | [admin/overview.html](admin/overview.html), [admin/bookings.html](admin/bookings.html), [admin/booking-details.html](admin/booking-details.html), [admin/booking-update-result.html](admin/booking-update-result.html), [admin/archived-bookings.html](admin/archived-bookings.html) | Live-synced status counts, searchable/filterable/sortable bookings, detail inspector, independent payment tracking & archive restore |
| Schedule, Alerts & Settings | [admin/calendar-conflicts.html](admin/calendar-conflicts.html), [admin/notifications.html](admin/notifications.html), [admin/notification-details.html](admin/notification-details.html), [admin/profile-settings.html](admin/profile-settings.html) | Calendar conflict review, Resend/WhatsApp notification log & owner profile settings |

---

## Interactive JavaScript Flows

1. **Live Booking Persistence (`LSDStore` in [assets/js/app.js](assets/js/app.js)):**
   - Pre-Pleating (`pre-pleating-step1`–`4`) and Bridal & Event Draping (`draping-step1`–`4` & `draping-form`) persist customer inputs in `localStorage`, hydrate the Review screen (`step4`), and generate a unique `LSD-2026-XXXX` booking ID on submit.
   - [pages/booking/success.html](pages/booking/success.html) displays the real customer Name, Service, Date, Details, Booking ID, and dynamically builds the `wa.me/918946092718?text=...` summary link.
2. **Admin Live Sync:**
   - Newly submitted bookings automatically increment the `New` count and prepend to [admin/overview.html](admin/overview.html) and [admin/bookings.html](admin/bookings.html), and hydrate [admin/booking-details.html](admin/booking-details.html) via `?ref=LSD-2026-XXXX`.
3. **Gallery & Image Viewer:**
   - Clicking any portfolio card on [index.html](index.html) or [pages/gallery.html](pages/gallery.html) opens [pages/gallery-viewer.html](pages/gallery-viewer.html) with `?item=0..3`.

---

## Booking Reference & Operational Status Model

- **Booking Reference Format:** `LSD-YYYY-XXXX` (e.g., `LSD-2026-0109`, `LSD-2026-0108`, `LSD-2026-0106`, `LSD-2026-0104`, `LSD-2026-0101`, `LSD-2026-0099`, `LSD-2026-0082`).
- **7 Operational Statuses:** `New`, `Contacted`, `Confirmed`, `In Progress`, `Completed`, `Cancelled`, `Rejected`.
- **Archive Separation:** Archiving ([admin/archived-bookings.html](admin/archived-bookings.html)) preserves the underlying operational status rather than overwriting it.
- **Independent Payment Tracking:** Payment status (`Unpaid`, `Awaiting Advance`, `Partially Paid`, `Fully Paid`), quoted amount, and advance amount are managed independently from operational booking status.

---

## Running Locally

No build tools or package managers are required:

1. Open [index.html](index.html) directly in a browser, **or**
2. Serve the project root with any static file server:

   ```bash
   npx serve .
   ```

   Then visit `http://localhost:3000` (or `http://localhost:3000/admin/login.html` for the Admin Portal).

---

## Business & Demo Data Notes

- Sample customer records in the Admin Portal (`Ananya Krishnan`, `Meera Sundaram`, `Divya Nair`, `Kavya Rao`, `Shreya Iyer`, `Pooja Menon`, `Lakshmi Bhat`) are explicitly labeled **DEMO DATA**.
- Email notifications reference **Resend** delivery logs, while WhatsApp buttons open pre-filled `https://wa.me/918946092718?...` chat drafts without claiming automated WhatsApp API delivery receipts.


---

## Live Customer Reviews (Supabase Realtime) & Google Analytics 4 Setup

Copy `.env.example` to `.env` (or add these variables in Vercel/Netlify Environment Variables):

```bash
VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

### 1. Enable Multi-User Live Reviews (Supabase)
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run [`supabase_reviews_schema.sql`](./supabase_reviews_schema.sql) to create the `reviews` table, RLS policies, and Realtime publication.
3. Paste `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from **Project Settings → API** into `.env`.
   *(When omitted, reviews gracefully run in `localStorage` fallback mode.)*

### 2. Enable Live Analytics (Google Analytics 4)
1. Create a GA4 Web Data Stream at [analytics.google.com](https://analytics.google.com) and copy the `G-XXXXXXXXXX` Measurement ID.
2. Paste it into `VITE_GA_MEASUREMENT_ID` in `.env` (or Vercel/Netlify dashboard).
3. Automatic SPA `page_view` events plus `booking_submitted`, `review_submitted`, and `whatsapp_cta_click` conversion events will stream live into GA4 Realtime.
