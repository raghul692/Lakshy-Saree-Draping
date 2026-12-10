import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import Breadcrumb from '../../components/common/Breadcrumb';
import usePageMeta from '../../hooks/usePageMeta';
import AnimatedAccordion from '../../components/motion/AnimatedAccordion';
import { useSiteConfig } from '../../context/SiteConfigContext';

const FAQ_TABS = [
  { id: 'all', label: 'All Topics' },
  { id: 'booking', label: 'Booking Process' },
  { id: 'prepleating', label: 'Pre-Pleating' },
  { id: 'draping', label: 'Bridal & Events' },
];

export default function FAQ() {
  usePageMeta({
    title: 'Frequently Asked Questions | Lakshy Saree Draping',
    description: 'Answers about saree pre-pleating turnaround, box-folding, bridal draping timings, and booking confirmation.',
  });
  const { faqs } = useSiteConfig();
  const [activeCat, setActiveCat] = useState('all');
  const publishedFaqs = (faqs || []).filter((i) => i.is_published !== false);
  const visible = (activeCat === 'all' ? publishedFaqs : publishedFaqs.filter((i) => (i.category || i.cat) === activeCat)).map(
    (item, idx) => ({
      q: item.question || item.q,
      a: item.answer || item.a,
      open: idx === 0,
    })
  );

  return (
    <PublicLayout>
      <div className="py-12 md:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8">
          <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'FAQ' }]} />
          <div>
            <p className="font-label text-label-md uppercase tracking-widest text-antique-gold-text mb-2">Help &amp; Guidance</p>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface mb-3">
              Frequently Asked Questions
            </h1>
            <p className="font-body text-body-lg text-on-surface-muted">
              Clear answers on how our request-based pre-pleating and bridal draping bookings work.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {FAQ_TABS.map((t) => {
              const active = activeCat === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveCat(t.id)}
                  className={
                    active
                      ? 'min-h-[44px] px-4 rounded-full bg-primary text-on-primary font-label text-label-sm'
                      : 'min-h-[44px] px-4 rounded-full bg-surface border border-outline-strong text-on-surface-muted font-label text-label-sm hover:border-antique-gold hover:text-primary'
                  }
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {visible.length === 0 ? (
            <div className="bg-surface border border-outline rounded-lg p-8 text-center flex flex-col items-center gap-3">
              <p className="font-headline text-headline-sm text-on-surface">No published questions in this topic yet.</p>
              <button
                type="button"
                onClick={() => setActiveCat('all')}
                className="min-h-[44px] px-5 rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary"
              >
                Show All Topics
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {visible.map((item) => (
                <AnimatedAccordion key={item.q} title={item.q} defaultOpen={Boolean(item.open)}>
                  {item.a}
                </AnimatedAccordion>
              ))}
            </div>
          )}

          <section className="bg-surface-container-low border border-outline rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">Need Help With a Booking Request?</h2>
              <p className="font-body text-body-sm text-on-surface-muted">
                Read our step-by-step booking guidance or contact us directly.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/booking-help"
                className="min-h-[44px] px-5 inline-flex items-center justify-center rounded border border-outline-strong bg-surface text-primary font-label text-label-md"
              >
                Booking Help
              </Link>
              <Link
                to="/contact"
                className="min-h-[44px] px-5 inline-flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-md"
              >
                Contact Us
              </Link>
            </div>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
