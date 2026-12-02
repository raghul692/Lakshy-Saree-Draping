import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { trackEvent } from '../../lib/analytics';

const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/services', label: 'Services' },
  { to: '/offers', label: 'Offers' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/track-booking', label: 'Track Booking' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export default function PublicLayout({ children, showMobileCta = false }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { pathname } = useLocation();

  const isActive = (to) => (to === '/' ? pathname === '/' : pathname.startsWith(to));

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface overflow-x-clip">
      {/* Luxury Editorial Header */}
      <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-sm border-b border-antique-gold/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-2 h-16 md:h-20">
            <Link
              to="/"
              className="flex items-center gap-2.5 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md"
              aria-label="Lakshy Saree Draping Home"
            >
              <img
                src="/assets/logo/lakshy-logo-transparent.png"
                alt="Lakshy Saree Draping"
                className="h-11 md:h-14 w-auto object-contain"
              />
            </Link>

            <nav aria-label="Primary" className="hidden md:flex items-center gap-8">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={
                    isActive(item.to)
                      ? 'font-label text-label-lg text-primary border-b border-antique-gold pb-1'
                      : 'font-label text-label-lg text-on-surface-muted hover:text-primary transition-colors duration-state-change'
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
                type="button"
                aria-label="Open menu"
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

        {/* Mobile Navigation Drawer */}
        {drawerOpen && (
          <div className="md:hidden border-t border-antique-gold/25 bg-surface px-4 py-5 max-h-[calc(100dvh-4rem)] overflow-y-auto shadow-lg">
            <nav aria-label="Mobile" className="flex flex-col gap-2.5">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setDrawerOpen(false)}
                  className={
                    isActive(item.to)
                      ? 'min-h-[44px] flex items-center px-3.5 rounded bg-silk-warm font-label text-label-lg text-primary border-l-2 border-antique-gold'
                      : 'min-h-[44px] flex items-center px-3.5 rounded font-label text-label-lg text-on-surface hover:bg-surface-container'
                  }
                >
                  {item.label}
                </Link>
              ))}
              <div className="pt-3 mt-1 border-t border-outline flex flex-col gap-2.5">
                <Link
                  to="/booking/pre-pleating/step-1"
                  onClick={() => setDrawerOpen(false)}
                  className="min-h-[44px] flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-lg"
                >
                  Book Pre-Pleating
                </Link>
                <Link
                  to="/booking/draping/step-1"
                  onClick={() => setDrawerOpen(false)}
                  className="min-h-[44px] flex items-center justify-center rounded border border-antique-gold bg-surface text-primary font-label text-label-lg"
                >
                  Book Bridal &amp; Event Draping
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Editorial Boutique Footer */}
      <footer
        className={`bg-plum-deep text-on-primary border-t border-antique-gold/40 ${
          showMobileCta ? 'pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0' : ''
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-10 border-b border-antique-gold/25">
            <div className="md:col-span-1 flex flex-col gap-3">
              <div className="inline-flex self-start rounded-md bg-[#310A1F] p-2 border border-antique-gold/35">
                <img
                  src="/assets/logo/lakshy-logo-full.png"
                  alt="Lakshy Saree Draping"
                  className="h-20 md:h-24 w-auto object-contain"
                />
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
                Saree Pre-Pleating
              </Link>
              <Link to="/booking/draping" className="font-body text-body-sm text-on-primary/80 hover:text-gold-container">
                Bridal &amp; Event Draping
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
              <p className="font-mono text-body-sm text-on-primary/90">8946092718</p>
              <p className="font-body text-body-sm text-on-primary/80">
                Chengalpattu, Kancheepuram &amp; Chennai
              </p>
              <a
                href="https://wa.me/918946092718?text=Hello%20Lakshy%20Saree%20Draping%2C%20I%20would%20like%20to%20enquire%20about%20a%20service."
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
              <Link to="/faq" className="hover:text-gold-container">FAQ</Link>
              <Link to="/legal/privacy-policy" className="hover:text-gold-container">Privacy Policy</Link>
              <Link to="/legal/terms-conditions" className="hover:text-gold-container">Terms &amp; Conditions</Link>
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
            href="https://wa.me/918946092718?text=Hello%20Lakshy%20Saree%20Draping"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent('whatsapp_cta_click', { source_page: 'mobile_sticky_bar' })}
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
