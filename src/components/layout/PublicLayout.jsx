import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { trackEvent } from '../../lib/analytics';
import { useSiteConfig } from '../../context/SiteConfigContext';
import NetworkStatusBanner from '../common/NetworkStatusBanner';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: 'home' },
  { to: '/services', label: 'Services', icon: 'design_services' },
  { to: '/offers', label: 'Offers', icon: 'sell' },
  { to: '/gallery', label: 'Gallery', icon: 'photo_library' },
  { to: '/track-booking', label: 'Track Booking', icon: 'track_changes' },
  { to: '/about', label: 'About', icon: 'info' },
  { to: '/contact', label: 'Contact', icon: 'call' },
];

export default function PublicLayout({ children, showMobileCta = false }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef(null);
  const menuBtnRef = useRef(null);
  const progressBarRef = useRef(null);
  const lenisRef = useRef(null);
  const { pathname } = useLocation();
  const { settings } = useSiteConfig();
  const waNum = String(settings.studio_whatsapp || '918946092718').replace(/\D/g, '') || '918946092718';

  const isActive = (to) => (to === '/' ? pathname === '/' : pathname.startsWith(to));

  // Public-only Lenis smooth scroll + Antique Gold Zari scroll progress bar
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const updateProgress = () => {
      if (!progressBarRef.current) return;
      const docEl = document.documentElement;
      const maxScroll = Math.max(1, docEl.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      progressBarRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };

    updateProgress();

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      window.addEventListener('scroll', updateProgress, { passive: true });
      return () => window.removeEventListener('scroll', updateProgress);
    }

    let rafId = null;
    let cancelled = false;
    let observer = null;

    import('lenis').then(({ default: Lenis }) => {
      if (cancelled) return;
      const lenis = new Lenis({
        lerp: 0.1,
        smoothWheel: true,
        touchMultiplier: 1.5,
      });
      lenisRef.current = lenis;

      const syncPauseState = () => {
        const hasOpenModal = Array.from(document.querySelectorAll('[role="dialog"]')).some(
          (el) => !el.closest('[aria-hidden="true"]') && !el.closest('[inert]')
        );
        if (hasOpenModal || document.body.style.overflow === 'hidden') {
          lenis.stop();
        } else {
          lenis.start();
        }
      };

      observer = new MutationObserver(syncPauseState);
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['style', 'aria-hidden', 'inert'],
      });

      lenis.on('scroll', updateProgress);
      window.addEventListener('scroll', updateProgress, { passive: true });

      const raf = (time) => {
        lenis.raf(time);
        rafId = window.requestAnimationFrame(raf);
      };
      rafId = window.requestAnimationFrame(raf);
      syncPauseState();
    }).catch(() => {});

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (observer) observer.disconnect();
      window.removeEventListener('scroll', updateProgress);
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
      }
    };
  }, []);

  // Explicitly pause/resume Lenis when mobile drawer opens/closes
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    const hasOpenModal = Array.from(document.querySelectorAll('[role="dialog"]')).some(
      (el) => !el.closest('[aria-hidden="true"]') && !el.closest('[inert]')
    );
    if (drawerOpen || hasOpenModal) lenis.stop();
    else lenis.start();
  }, [drawerOpen]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    const prevFocus = document.activeElement;
    document.body.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      const container = drawerRef.current;
      const firstFocusable = container?.querySelector('button, a[href], [tabindex]:not([tabindex="-1"])');
      if (firstFocusable) firstFocusable.focus();
    }, 30);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setDrawerOpen(false);
        return;
      }
      if (e.key === 'Tab' && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      if (menuBtnRef.current) {
        menuBtnRef.current.focus();
      } else if (prevFocus && typeof prevFocus.focus === 'function') {
        prevFocus.focus();
      }
    };
  }, [drawerOpen]);

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface overflow-x-clip">
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>
      <NetworkStatusBanner mode="public" />
      {settings.maintenance_banner_enabled && settings.maintenance_banner_text && (
        <div role="status" className="bg-plum-deep text-gold-container border-b border-antique-gold/40 px-4 py-2 text-center font-label text-label-sm">
          {settings.maintenance_banner_text}
        </div>
      )}
      {/* Luxury Editorial Header */}
      <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-sm border-b border-antique-gold/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-2 h-16 md:h-20">
            <Link
              to="/"
              className="flex items-center gap-2.5 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md py-1"
              aria-label="Lakshy Saree Draping Home"
            >
              <img
                src="/assets/logo/lakshy-logo-mark.webp"
                alt=""
                aria-hidden="true"
                width={48}
                height={48}
                className="h-10 w-10 md:h-12 md:w-12 rounded-md border border-antique-gold/45 bg-plum-deep p-0.5 object-contain shrink-0"
              />
              <span className="flex flex-col min-w-0">
                <span className="font-display font-semibold tracking-[0.12em] text-primary text-[19px] sm:text-[22px] leading-none">
                  LAKSHY
                </span>
                <span className="font-label font-semibold tracking-[0.2em] text-antique-gold-text text-[9.5px] sm:text-[10.5px] leading-none mt-1 truncate">
                  SAREE DRAPING
                </span>
              </span>
            </Link>

            <nav aria-label="Primary" className="hidden md:flex items-center gap-6">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={
                    isActive(item.to)
                      ? 'min-h-[44px] inline-flex items-center px-1.5 font-label text-label-lg text-primary border-b-2 border-antique-gold'
                      : 'min-h-[44px] inline-flex items-center px-1.5 font-label text-label-lg text-on-surface-muted hover:text-primary transition-colors duration-state-change'
                  }
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="flex items-center gap-3">
              <Link
                to="/services"
                className="hidden sm:inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg transition-all duration-state-change hover:bg-secondary border border-antique-gold/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                <span>Book Your Slot</span>
                <span className="material-symbols-outlined text-body-lg" aria-hidden="true">arrow_forward</span>
              </Link>
              <button
                ref={menuBtnRef}
                type="button"
                aria-label={drawerOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={drawerOpen}
                onClick={() => setDrawerOpen((v) => !v)}
                className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded border border-outline bg-surface text-on-surface hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  {drawerOpen ? 'close' : 'menu'}
                </span>
              </button>
            </div>
          </div>
        </div>
        {/* Hairline Antique Gold Zari Scroll Progress Bar */}
        <div className="h-[2px] w-full bg-outline/30 overflow-hidden" aria-hidden="true">
          <div
            ref={progressBarRef}
            style={{ transform: 'scaleX(0)' }}
            className="h-full w-full origin-left bg-gradient-to-r from-antique-gold via-gold-container to-antique-gold will-change-transform"
          />
        </div>
      </header>

      {/* Native Slide-Over Mobile Drawer & Dimmed Backdrop */}
      <div
        aria-hidden={!drawerOpen}
        inert={!drawerOpen ? true : undefined}
        className={`fixed inset-0 z-50 md:hidden transition-all duration-300 ${
          drawerOpen ? 'opacity-100 visible pointer-events-auto' : 'opacity-0 invisible pointer-events-none'
        }`}
      >
        <div
          onClick={() => setDrawerOpen(false)}
          className="absolute inset-0 bg-plum-deep/55 backdrop-blur-xs"
          aria-hidden="true"
        />
        <div
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className={`absolute inset-y-0 right-0 w-[82vw] max-w-xs bg-surface border-l border-antique-gold/40 shadow-2xl flex flex-col justify-between transition-transform duration-300 ease-out ${
            drawerOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between px-4 h-16 border-b border-antique-gold/25 shrink-0">
            <img
              src="/assets/logo/lakshy-logo-transparent.webp"
              alt="Lakshy Saree Draping"
              width={80}
              height={83}
              className="h-9 w-auto object-contain"
            />
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
              className="w-10 h-10 inline-flex items-center justify-center rounded border border-outline bg-surface text-on-surface hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="material-symbols-outlined" aria-hidden="true">close</span>
            </button>
          </div>

          <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setDrawerOpen(false)}
                className={
                  isActive(item.to)
                    ? 'min-h-[44px] flex items-center gap-3 px-3.5 rounded-md bg-silk-warm font-label text-label-lg text-primary border-l-2 border-antique-gold'
                    : 'min-h-[44px] flex items-center gap-3 px-3.5 rounded-md font-label text-label-lg text-on-surface hover:bg-surface-container'
                }
              >
                <span className="material-symbols-outlined text-[20px] text-antique-gold-text" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>

          <div className="p-4 border-t border-outline bg-surface-container-low flex flex-col gap-2.5 pb-[max(1rem,env(safe-area-inset-bottom))] shrink-0">
            <Link
              to="/booking/pre-pleating/step-1"
              onClick={() => setDrawerOpen(false)}
              className="min-h-[44px] flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary"
            >
              Book Pre-Pleating
            </Link>
            <Link
              to="/booking/draping/step-1"
              onClick={() => setDrawerOpen(false)}
              className="min-h-[44px] flex items-center justify-center rounded border border-antique-gold bg-surface text-primary font-label text-label-md hover:bg-silk-warm"
            >
              Book Bridal &amp; Event Draping
            </Link>
          </div>
        </div>
      </div>

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">{children}</main>

      {/* Editorial Boutique Footer */}
      <footer
        className={`bg-plum-deep text-on-primary border-t border-antique-gold/40 ${
          showMobileCta ? 'pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0' : ''
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-10 border-b border-antique-gold/25">
            <div className="md:col-span-1 flex flex-col gap-3">
              <div className="inline-flex items-center gap-3 self-start rounded-md bg-[#310A1F] px-3 py-2.5 border border-antique-gold/40">
                <img
                  src="/assets/logo/lakshy-logo-mark.webp"
                  alt=""
                  aria-hidden="true"
                  width={48}
                  height={48}
                  loading="lazy"
                  decoding="async"
                  className="h-12 w-12 object-contain shrink-0"
                />
                <span className="flex flex-col">
                  <span className="font-display font-semibold tracking-[0.14em] text-gold-container text-[20px] leading-none">
                    LAKSHY
                  </span>
                  <span className="font-label font-semibold tracking-[0.2em] text-antique-gold text-[10px] leading-none mt-1">
                    SAREE DRAPING
                  </span>
                </span>
              </div>
              <p className="font-body text-body-sm text-on-primary/80">
                Bespoke saree pre-pleating and bridal &amp; event draping atelier led by Mrs. Poonguzhali.
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <h3 className="font-label text-label-md uppercase tracking-wider text-antique-gold mb-1">Navigation</h3>
              <Link to="/" className="font-body text-body-sm text-on-primary/80 hover:text-gold-container">Home</Link>
              <Link to="/services" className="font-body text-body-sm text-on-primary/80 hover:text-gold-container">Services</Link>
              <Link to="/gallery" className="font-body text-body-sm text-on-primary/80 hover:text-gold-container">Gallery</Link>
              <Link to="/about" className="font-body text-body-sm text-on-primary/80 hover:text-gold-container">About</Link>
              <Link to="/contact" className="font-body text-body-sm text-on-primary/80 hover:text-gold-container">Contact</Link>
            </div>

            <div className="flex flex-col gap-2.5">
              <h3 className="font-label text-label-md uppercase tracking-wider text-antique-gold mb-1">Booking</h3>
              <Link to="/booking/pre-pleating/step-1" className="font-body text-body-sm text-on-primary/80 hover:text-gold-container">
                Book Saree Pre-Pleating
              </Link>
              <Link to="/booking/draping" className="font-body text-body-sm text-on-primary/80 hover:text-gold-container">
                Book Bridal &amp; Event Draping
              </Link>
              <Link to="/track-booking" className="font-body text-body-sm text-on-primary/80 hover:text-gold-container">
                Track Your Booking
              </Link>
              <Link to="/booking-help" className="font-body text-body-sm text-on-primary/80 hover:text-gold-container">
                Booking Help
              </Link>
            </div>

            <div className="flex flex-col gap-3">
              <h3 className="font-label text-label-md uppercase tracking-wider text-antique-gold">Concierge</h3>
              <p className="font-mono text-body-sm text-on-primary/90 tabular-nums">{settings.studio_phone || '8946092718'}</p>
              <p className="font-body text-body-sm text-on-primary/80">
                {settings.studio_address || 'No. 38, 7th Street, West Anna Nagar, Narayanapuram, Pallikaranai, Chennai - 600100'}
              </p>
              <a
                href={`https://wa.me/${waNum}?text=Hello%20Lakshy%20Saree%20Draping%2C%20I%20would%20like%20to%20enquire%20about%20a%20service.`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('whatsapp_cta_click', { source_page: 'footer' })}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded bg-success text-on-success font-label text-label-md hover:opacity-90 w-fit"
              >
                <span className="material-symbols-outlined text-body-lg" aria-hidden="true">chat</span>
                <span>Message on WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-body text-body-sm text-on-primary/70">
            <p>© 2026 Lakshy Saree Draping. All rights reserved.</p>
            <div className="flex flex-wrap items-center gap-5">
              <Link to="/guides" className="hover:text-gold-container">Bridal Guides</Link>
              <Link to="/partners" className="hover:text-gold-container">Partners &amp; MUA Kit</Link>
              <Link to="/faq" className="hover:text-gold-container">FAQ</Link>
              <Link to="/legal/privacy-policy" className="hover:text-gold-container">Privacy Policy</Link>
              <Link to="/legal/terms-conditions" className="hover:text-gold-container">Terms &amp; Conditions</Link>
              <Link to="/legal/cancellation-policy" className="hover:text-gold-container">Cancellation Policy</Link>
              <Link to="/admin/login" className="hover:text-gold-container">Admin</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Sticky Mobile Concierge Bar */}
      {showMobileCta && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur-sm border-t border-antique-gold/40 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center gap-3 shadow-sm">
          <Link
            to="/services"
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded bg-primary text-on-primary font-label text-label-lg"
          >
            <span>Book Your Slot</span>
            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">arrow_forward</span>
          </Link>
          <a
            href={`https://wa.me/${waNum}?text=Hello%20Lakshy%20Saree%20Draping`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent('whatsapp_cta_click', { source: 'mobile_sticky_bar' })}
            aria-label="Contact via WhatsApp"
            className="min-h-[44px] px-4 inline-flex items-center justify-center rounded bg-success text-on-success font-label text-label-md gap-1.5"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">chat</span>
            <span>WhatsApp</span>
          </a>
        </div>
      )}
    </div>
  );
}
