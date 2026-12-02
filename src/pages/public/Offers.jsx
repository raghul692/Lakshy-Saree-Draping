import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import BackButton from '../../components/common/BackButton';
import PullToRefresh from '../../components/motion/PullToRefresh';
import TiltCard from '../../components/motion/TiltCard';
import { trackEvent } from '../../lib/analytics';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import usePageMeta from '../../hooks/usePageMeta';

export default function Offers() {
  usePageMeta({
    title: 'Seasonal & Muhurtham Offers | Lakshy Saree Draping',
    description: 'View active bridal trousseau pre-pleating and seasonal wedding draping offers from Lakshy Saree Draping.',
  });
  const [cmsOffers, setCmsOffers] = useState([]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const today = new Date().toISOString().split('T')[0];
    supabase
      .from('seasonal_offers')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!error && Array.isArray(data)) {
          const valid = data.filter((o) => {
            if (o.starts_at && o.starts_at > today) return false;
            if (o.ends_at && o.ends_at < today) return false;
            return true;
          });
          setCmsOffers(valid);
        }
      });
  }, []);

  return (
    <PublicLayout>
      <PullToRefresh onRefresh={() => Promise.resolve()} toastMessage="Latest seasonal offers synced">
      <div className="py-12 md:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-10">
          <BackButton fallbackTo="/" label="Back" className="self-start -mb-4" />
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="font-label text-label-md uppercase tracking-widest text-antique-gold-text mb-2">
                Promotions &amp; Packages
              </p>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface mb-2">
                Seasonal &amp; Occasion Offers
              </h1>
              <p className="font-body text-body-md text-on-surface-muted max-w-[62ch] text-pretty">
                Special bridal trousseau, bulk pre-pleating, and festive offers will be published here once confirmed by Lakshy Saree Draping.
              </p>
            </div>
          </div>

          {cmsOffers.length > 0 && (
            <section aria-label="Active Seasonal Offers" className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {cmsOffers.map((offer) => (
                <article
                  key={offer.id}
                  className="bg-surface border border-antique-gold/50 rounded-lg p-6 flex flex-col justify-between gap-4 shadow-xs"
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-gold-container text-on-gold-container font-label text-label-sm">
                        {offer.badge}
                      </span>
                      {offer.valid_until && (
                        <span className="font-mono text-label-sm text-on-surface-muted">{offer.valid_until}</span>
                      )}
                    </div>
                    <h2 className="font-headline text-headline-md text-on-surface">{offer.title}</h2>
                    {offer.discount_note && (
                      <p className="font-label text-label-md text-primary">{offer.discount_note}</p>
                    )}
                    <p className="font-body text-body-md text-on-surface-muted">{offer.description}</p>
                  </div>
                  <Link
                    to={offer.cta_route || '/services'}
                    className="min-h-[44px] px-5 py-2 inline-flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary self-start"
                  >
                    Book With Offer
                  </Link>
                </article>
              ))}
            </section>
          )}

          {cmsOffers.length === 0 && (
            <section className="bg-surface border border-outline rounded-lg p-8 md:p-12 text-center flex flex-col items-center gap-5">
              <div className="w-14 h-14 rounded-full bg-gold-container text-antique-gold-text flex items-center justify-center">
                <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">sell</span>
              </div>
              <span className="px-3 py-1 rounded-full bg-surface-container border border-outline font-label text-label-sm uppercase text-on-surface-muted">
                Pending Owner Confirmation
              </span>
              <h2 className="font-headline text-headline-lg text-on-surface">Current Offers Are Available on Enquiry</h2>
              <p className="font-body text-body-md text-on-surface-muted max-w-lg">
                We do not publish unconfirmed discounts or promotional packages. To enquire about bridal trousseau pre-pleating or group wedding draping quotes, please contact Mrs. Poonguzhali directly.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <a
                  href="https://wa.me/918946092718?text=Hello%20Lakshy%20Saree%20Draping%2C%20I%20would%20like%20to%20enquire%20about%20current%20offers%20and%20pricing."
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('whatsapp_cta_click', { source_page: 'offers' })}
                  className="min-h-[44px] px-6 py-2.5 inline-flex items-center gap-2 rounded bg-success text-on-success font-label text-label-lg hover:opacity-90"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">chat</span>
                  <span>Enquire on WhatsApp</span>
                </a>
                <Link
                  to="/services"
                  className="min-h-[44px] px-6 py-2.5 inline-flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary"
                >
                  Explore Services
                </Link>
                <Link
                  to="/contact"
                  className="min-h-[44px] px-6 py-2.5 inline-flex items-center justify-center rounded border border-outline-strong bg-surface text-primary font-label text-label-lg hover:bg-surface-container"
                >
                  Contact Us
                </Link>
              </div>
            </section>
          )}
        </div>
      </div>
      </PullToRefresh>
    </PublicLayout>
  );
}
