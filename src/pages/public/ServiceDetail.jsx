import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import Breadcrumb from '../../components/common/Breadcrumb';
import BoutiqueImage from '../../components/common/BoutiqueImage';
import ReviewsSection from '../../components/reviews/ReviewsSection';
import { useSiteConfig } from '../../context/SiteConfigContext';
import usePageMeta from '../../hooks/usePageMeta';
import { trackFirstPartyEvent } from '../../lib/analytics';

const SERVICE_CONFIG = {
  'pre-pleating': {
    eyebrow: 'Service Detail · Pre-Pleating',
    title: 'Saree Pre-Pleating',
    lead: 'Crisp, ready-to-wear pleats and neatly folded pallus prepared ahead of your celebration—saving dressing time while protecting delicate silk and zari.',
    ctaText: 'Request Pre-Pleating',
    ctaTo: '/booking/pre-pleating/step-1',
    secondaryText: 'Ask a Question',
    img: '/assets/images/pre-pleating-box-folded.webp',
    imgAlt: 'Neatly pre-pleated silk sarees arranged for handover',
    highlights: [
      ['Tailored Measurements', 'Shoulder pallu width and waist-to-floor pleats matched to your height and comfort.'],
      ['Pin-Safe Silk Care', 'Controlled steam setting and zari-safe folding for Kanjeevaram, Banarasi, organza, and tissue sarees.'],
      ['Turnaround Options', 'Standard (24–48 hours) and Express (same-day / 12-hour with surcharge) via Studio drop-off or Porter/courier.'],
    ],
    panelTitle: 'Ready to Schedule Pre-Pleating?',
    panelDesc: 'Submit your saree count, fabric notes, drop-off date, and required ready date.',
    panelBtn: 'Start Pre-Pleating Form',
  },
  'bridal-draping': {
    eyebrow: 'Service Detail · Bridal Draping',
    title: 'Bridal Saree Draping',
    lead: 'Calm, meticulous on-site bridal draping timed to your Muhurtham, photography schedule, and reception wardrobe changes.',
    ctaText: 'Request Bridal Draping',
    ctaTo: '/booking/draping/step-1',
    secondaryText: 'Enquire on Contact Page',
    img: '/assets/images/bridal-kanjeevaram-pallu.webp',
    imgAlt: 'Crimson and gold bridal Kanjeevaram silk saree with traditional bridal jewellery',
    highlights: [
      ['Muhurtham Punctuality', 'Early-morning venue arrival planned around your Muhurtham and makeup schedule.'],
      ['Multi-Session Support', 'Add Engagement, Muhurtham, and Evening Reception sessions in a single request.'],
      ['Zari-Safe Comfort', 'Balanced, breathable pleats and micro-pinning built to hold through rituals and photos.'],
    ],
    panelTitle: 'Plan Your Bridal Draping',
    panelDesc: 'Share your Muhurtham date, preferred arrival time, venue address, and session details.',
    panelBtn: 'Start Draping Form',
  },
  'wedding-event-draping': {
    eyebrow: 'Service Detail · Event & Family Draping',
    title: 'Wedding & Event Draping',
    lead: 'Coordinated on-site saree draping for bridesmaids, family members, and guests across engagements, weddings, and receptions.',
    ctaText: 'Request Event Draping',
    ctaTo: '/booking/draping/step-1',
    secondaryText: 'Contact Business',
    img: '/assets/images/wedding-guest-silk-collection.webp',
    imgAlt: 'Royal blue and antique gold silk saree styled for wedding and event occasions',
    highlights: [
      ['Group Coordination', 'Specify the number of people requiring draping so we can plan timing accurately.'],
      ['Diverse Fabrics', 'Experience across Kanjeevaram, Banarasi, chiffon, georgette, and designer sarees.'],
      ['Multiple Venues', 'Support for separate pre-wedding, ceremony, and reception venues in one request.'],
    ],
    panelTitle: 'Request Event Draping',
    panelDesc: 'Tell us your event type, headcount, date, and venue so our team can verify availability.',
    panelBtn: 'Start Draping Form',
  },
};

export default function ServiceDetail({ type = 'pre-pleating' }) {
  const { contentBlocks } = useSiteConfig();
  useEffect(() => {
    trackFirstPartyEvent('service_view', { source: 'service_detail' }, type);
  }, [type]);
  const baseCfg = SERVICE_CONFIG[type] || SERVICE_CONFIG['pre-pleating'];
  const liveLeadMap = {
    'pre-pleating': contentBlocks.services?.prePleatingLead,
    'bridal-draping': contentBlocks.services?.bridalLead,
    'wedding-event-draping': contentBlocks.services?.eventLead,
  };
  const cfg = {
    ...baseCfg,
    lead: liveLeadMap[type] || baseCfg.lead,
  };

  usePageMeta({
    title: `${cfg.title} | Lakshy Saree Draping`,
    description: cfg.lead,
  });

  const panelEyebrow = type === 'pre-pleating' ? 'Pin-Safe Silk Care' : 'Muhurtham-Ready Atelier';

  return (
    <PublicLayout showMobileCta>
      <div className="py-12 md:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 flex flex-col gap-5">
              <Breadcrumb
                items={[
                  { label: 'Home', to: '/' },
                  { label: 'Services', to: '/services' },
                  { label: cfg.title },
                ]}
              />
              <p className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text">{cfg.eyebrow}</p>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface">{cfg.title}</h1>
              <p className="font-body text-body-lg text-on-surface-muted">{cfg.lead}</p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to={cfg.ctaTo}
                  className="min-h-[44px] px-6 py-2.5 inline-flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary"
                >
                  {cfg.ctaText}
                </Link>
                <Link
                  to="/contact"
                  className="min-h-[44px] px-6 py-2.5 inline-flex items-center justify-center rounded border border-antique-gold bg-surface text-primary font-label text-label-lg hover:bg-silk-warm"
                >
                  {cfg.secondaryText}
                </Link>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="aspect-[4/3] rounded-lg overflow-hidden border border-antique-gold/50 bg-surface-container">
                <BoutiqueImage src={cfg.img} alt={cfg.imgAlt} loading="eager" className="w-full h-full object-cover" />
              </div>
            </div>
          </div>

          <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {cfg.highlights.map(([title, body]) => (
              <div key={title} className="bg-surface border border-outline rounded-lg p-6 hover:border-antique-gold transition-colors">
                <h2 className="font-headline text-headline-md text-on-surface mb-2">{title}</h2>
                <p className="font-body text-body-md text-on-surface-muted">{body}</p>
              </div>
            ))}
          </section>

          <section className="bg-plum-deep text-on-primary border border-antique-gold/40 rounded-lg p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <span className="font-label text-label-sm uppercase tracking-wider text-antique-gold">{panelEyebrow}</span>
              <h2 className="font-headline text-headline-md text-gold-container mt-1">{cfg.panelTitle}</h2>
              <p className="font-body text-body-md text-on-primary/80">{cfg.panelDesc}</p>
            </div>
            <Link
              to={cfg.ctaTo}
              className="min-h-[44px] px-6 py-2.5 inline-flex items-center justify-center rounded bg-surface text-primary font-label text-label-lg hover:bg-gold-container shrink-0"
            >
              {cfg.panelBtn}
            </Link>
          </section>

          <ReviewsSection
            defaultService={
              type === 'pre-pleating'
                ? 'Saree Pre-Pleating'
                : type === 'wedding-event-draping'
                ? 'Wedding & Event Draping'
                : 'Bridal Draping'
            }
            compact
          />
        </div>
      </div>
    </PublicLayout>
  );
}
