import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import Breadcrumb from '../../components/common/Breadcrumb';
import PullToRefresh from '../../components/motion/PullToRefresh';
import SkeletonLoader from '../../components/loaders/SkeletonLoader';
import { trackEvent } from '../../lib/analytics';
import { publicRestSelect } from '../../lib/supabaseClient';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { formatDisplayDateIST, getTodayIST, sanitizeInternalRoute } from '../../lib/validation';
import usePageMeta from '../../hooks/usePageMeta';

export default function Offers() {
  usePageMeta({
    title: 'Seasonal & Muhurtham Offers | Lakshy Saree Draping',
    description: 'View active bridal trousseau pre-pleating and seasonal wedding draping offers from Lakshy Saree Draping.',
  });
  const { settings } = useSiteConfig();
  const waNum = String(settings.studio_whatsapp || '918946092718').replace(/\D/g, '') || '918946092718';
  const [cmsOffers, setCmsOffers] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadOffers = useCallback(async () => {
    setLoading(true);
    try {
      const today = getTodayIST();
      const { data, error } = await publicRestSelect('seasonal_offers', 'select=*&is_active=eq.true&order=created_at.desc');
      if (!error && Array.isArray(data)) {
        const valid = data.filter((o) => {
          if (o.starts_at && o.starts_at > today) return false;
          if (o.ends_at && o.ends_at < today) return false;
          return true;
        });
        setCmsOffers(valid);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOffers();
  }, [loadOffers]);

  return (
    <PublicLayout showMobileCta>
      <PullToRefresh onRefresh={loadOffers} toastMessage="Latest seasonal offers synced">
      <div className="py-12 md:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-10">
          <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Offers' }]} />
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

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <SkeletonLoader variant="card" count={2} />
            </div>
          ) : cmsOffers.length > 0 ? (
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
                        <span className="font-mono text-label-sm text-on-surface-muted tabular-nums">
                          {formatDisplayDateIST(offer.valid_until, offer.valid_until)}
                        </span>
                      )}
                    </div>
                    <h2 className="font-headline text-headline-md text-on-surface">{offer.title}</h2>
                    {offer.discount_note && (
                      <p className="font-label text-label-md text-primary">{offer.discount_note}</p>
                    )}
                    <p className="font-body text-body-md text-on-surface-muted">{offer.description}</p>
                  </div>
                  <Link
                    to={sanitizeInternalRoute(offer.cta_route, '/services')}
                    className="min-h-[44px] px-5 py-2 inline-flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary self-start"
                  >
                    Book With Offer
                  </Link>
                </article>
              ))}
            </section>
          ) : (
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
                  href={`https://wa.me/${waNum}?text=Hello%20Lakshy%20Saree%20Draping%2C%20I%20would%20like%20to%20enquire%20about%20current%20offers%20and%20pricing.`}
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
