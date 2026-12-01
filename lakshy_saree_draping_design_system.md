---
name: "Lakshy Saree Draping"
description: "Editorial Indian boutique service design system pairing warm ivory silk grounds, deep plum-burgundy, and restrained antique gold accents."
---

# Lakshy Saree Draping — Design System

## Overview

Lakshy Saree Draping is a bespoke Indian saree pre-pleating, bridal saree draping, and wedding/event draping service. The design system balances editorial luxury with operational clarity: warm, tactile ivory surfaces and refined serif typography for the public booking experience, paired with structured, high-contrast tables and status indicators for the owner's mobile-first admin dashboard.

- **Brand Personality:** Elegant, trustworthy, traditional with a modern touch, warm, personal.
- **Design Style:** Minimalist editorial boutique — generous whitespace, crisp 1px hairlines, subtle silk-toned surface tiers, and restrained antique gold accents. No glassmorphism, no heavy drop shadows, no decorative gradients, and no fabricated badges or testimonials.

## Colors

The palette anchors on a deep plum-burgundy primary (`#632C43`) and secondary (`#81445B`) set against warm ivory silk grounds (`#F8F5EF` and `#FFFEFA`). Muted antique gold (`#B79A68`) is reserved strictly for fine hairlines, subtle active indicators, and editorial accents—never for large fills or shiny gradients. Semantic status colors are restrained and accessible for operational booking states (`New`, `Contacted`, `Confirmed`, `In Progress`, `Completed`, `Cancelled`).

```yaml
colors:
  primary: "#632C43"
  on-primary: "#FFFFFF"
  primary-container: "#FFECF0"
  on-primary-container: "#380820"
  secondary: "#81445B"
  on-secondary: "#FFFFFF"
  secondary-container: "#FFD9E3"
  on-secondary-container: "#38081F"
  antique-gold: "#B79A68"
  antique-gold-text: "#6E552A"
  gold-container: "#FFEED8"
  on-gold-container: "#402D05"
  background: "#F8F5EF"
  on-background: "#292522"
  surface: "#FFFEFA"
  on-surface: "#292522"
  on-surface-muted: "#6B655E"
  surface-container-low: "#F8F5EF"
  surface-container: "#F3F0EA"
  surface-container-high: "#EAE4DA"
  outline: "#E8E0D6"
  outline-strong: "#C9C6C1"
  success: "#2E6B4E"
  on-success: "#FFFFFF"
  success-container: "#E6F2EC"
  on-success-container: "#163B2A"
  warning: "#8F6014"
  on-warning: "#FFFFFF"
  warning-container: "#FBF3E2"
  on-warning-container: "#4A3106"
  error: "#9E2A2B"
  on-error: "#FFFFFF"
  error-container: "#FBEAEA"
  on-error-container: "#4D1112"
  info: "#3D5A73"
  on-info: "#FFFFFF"
  info-container: "#EBF1F6"
  on-info-container: "#1E3040"
```

## Typography

**Cormorant Garamond** brings editorial poise to display and section headings, while **Manrope** provides clean, highly legible UI copy, form labels, and dense admin tables. **Red Hat Mono** is used for booking references (`LSD-2026-0104`), timestamps, and numeric figures. Every display or headline level larger than `32px` includes a `-mobile` counterpart.

```yaml
typography:
  display-lg:
    fontFamily: "Cormorant Garamond"
    fontSize: 56px
    fontWeight: 500
    lineHeight: 62px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Cormorant Garamond"
    fontSize: 32px
    fontWeight: 500
    lineHeight: 38px
    letterSpacing: -0.25px
  display-md:
    fontFamily: "Cormorant Garamond"
    fontSize: 40px
    fontWeight: 500
    lineHeight: 46px
    letterSpacing: -0.25px
  display-md-mobile:
    fontFamily: "Cormorant Garamond"
    fontSize: 28px
    fontWeight: 500
    lineHeight: 34px
    letterSpacing: -0.2px
  headline-lg:
    fontFamily: "Cormorant Garamond"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.15px
  headline-md:
    fontFamily: "Cormorant Garamond"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: 0px
  headline-sm:
    fontFamily: "Manrope"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Manrope"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Manrope"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Manrope"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Manrope"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Manrope"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.2px
  label-md:
    fontFamily: "Manrope"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.4px
  label-sm:
    fontFamily: "Manrope"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

The public site uses a **Fixed-Max-Width Editorial Grid** (`max-w-7xl`, 1280px) on desktop and laptop, collapsing gracefully to a single-column **Fluid Grid** on tablet (`768px`) and mobile (`390px` / `320px`) with `16px`–`24px` page margins. The admin dashboard uses a collapsible left sidebar on desktop and a bottom/drawer navigation pattern on mobile, with `44px` minimum touch targets on all interactive controls. All spacing derives from a strict `4px`/`8px` base scale.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 64px
  page-margin: 24px
```

## Elevation & Depth

Depth is conveyed primarily through **tonal surface layering** (`background` `#F8F5EF` vs `surface` `#FFFEFA` vs `surface-container` `#F3F0EA`) and **crisp 1px `#E8E0D6` borders**. Cards and sticky bars use subtle, warm-tinted ambient shadows only when elevated above content, avoiding heavy drop shadows or glassmorphism blurs.

## Shapes

Corner radii are restrained and architectural—never oversized bubbly pills on large cards. Buttons and inputs use `6px` (`DEFAULT`), editorial cards and containers use `8px` (`md`) or `12px` (`lg`), and status badges/pills use `full`.

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
```

## Motion & Micro-interaction

Motion is calm, unhurried, and respectful of `prefers-reduced-motion`. Interactive button and link states respond within `150ms`, while drawers, modals, and form-step transitions enter smoothly over `250ms` using `transform` and `opacity` only.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of Voice:** Warm, respectful, clear, and transparent. Never pushy or salesy; never claim instant booking confirmation.
- **Capitalisation:** Sentence case for body copy, form labels, and descriptions; Title Case for navigation links, primary headings, and action buttons.
- **Terminology:** Always distinguish between **Booking Request** (customer submission awaiting review) and **Confirmed Booking** (manually verified by the owner). Never use "Order", "Cart", or "Checkout".
- **Placeholders & Integrity:** Never invent pricing, turnaround times, business phone numbers, addresses, or customer reviews. Use explicit bracketed placeholders (`[Business Phone Number]`, `[Confirmed Pricing]`, `[Working Hours]`) for unconfirmed business details, and clearly mark demo admin records as sample data.
- **Do's and Don'ts:**
  - **Do** keep Pre-Pleating and Bridal/Event Draping as separate booking journeys.
  - **Do** keep Archive as a separate record action, never a booking status.
  - **Don't** imply WhatsApp messages are sent automatically via an API; always frame WhatsApp as opening a pre-filled `wa.me` link.
  - **Don't** use glassmorphism (`backdrop-blur`), neon glows, or excessive gold gradients.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
