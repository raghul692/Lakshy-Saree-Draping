import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import BackButton from '../../components/common/BackButton';
import usePageMeta from '../../hooks/usePageMeta';
import AnimatedAccordion from '../../components/motion/AnimatedAccordion';

const FAQ_TABS = [
  { id: 'all', label: 'All Topics' },
  { id: 'booking', label: 'Booking Process' },
  { id: 'prepleating', label: 'Pre-Pleating' },
  { id: 'draping', label: 'Bridal & Events' },
];

const FAQ_ITEMS = [
  {
    cat: 'booking',
    q: 'Does submitting a form confirm my booking automatically?',
    a: 'No. Submitting a Pre-Pleating or Bridal & Event Draping form creates a booking request with status "New". Mrs. Poonguzhali reviews date, timing, and venue availability manually and contacts you directly to confirm.',
    open: true,
  },
  {
    cat: 'booking',
    q: 'How will I know my booking reference?',
    a: 'Immediately after submitting your request, you will see a confirmation screen with your reference ID (format: LSD-YYYY-XXXX) and a button to share your summary via WhatsApp.',
  },
  {
    cat: 'prepleating',
    q: 'How are sarees handed over for pre-pleating?',
    a: 'You can select either customer drop-off and collection at Lakshy Saree Draping Studio, Madurantakam, Chengalpattu or customer-arranged Porter / courier once readiness is confirmed.',
  },
  {
    cat: 'prepleating',
    q: 'Can I include different saree fabrics in one pre-pleating request?',
    a: 'Yes. Step 2 of the Pre-Pleating form lets you enter your total saree quantity and add separate fabric and handling notes for Kanjeevaram, organza, tissue, or designer sarees.',
  },
  {
    cat: 'draping',
    q: 'Can I book draping for multiple wedding functions (Muhurtham + Reception)?',
    a: 'Yes. In the Bridal & Event Draping form, you can add multiple event sessions—each with its own date, preferred time, and venue instructions.',
  },
  {
    cat: 'draping',
    q: 'Are early-morning Muhurtham timings supported?',
    a: 'Yes, early-morning bridal Muhurtham appointments are available by arrangement outside regular hours (9:00 AM – 6:00 PM IST), subject to manual schedule confirmation.',
  },
  {
    cat: 'booking',
    q: 'How are payments handled?',
    a: 'No online payment is collected on the website. Any quote or advance arrangement is discussed directly with you upon booking confirmation and tracked offline (UPI or cash).',
  },
];

export default function FAQ() {
  usePageMeta({
    title: 'Frequently Asked Questions | Lakshy Saree Draping',
    description: 'Answers about saree pre-pleating turnaround, box-folding, bridal draping timings, and booking confirmation.',
  });
  const [activeCat, setActiveCat] = useState('all');
  const visible = activeCat === 'all' ? FAQ_ITEMS : FAQ_ITEMS.filter((i) => i.cat === activeCat);

  return (
    <PublicLayout>
      <div className="py-12 md:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8">
          <BackButton fallbackTo="/" label="Back" className="self-start -mb-4" />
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
            {FAQ_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveCat(t.id)}
                className={
                  activeCat === t.id
                    ? 'min-h-[40px] px-4 rounded-full bg-primary text-on-primary font-label text-label-sm'
                    : 'min-h-[40px] px-4 rounded-full bg-surface border border-outline text-on-surface-muted font-label text-label-sm'
                }
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3">
            {visible.map((item) => (
              <AnimatedAccordion key={item.q} title={item.q} defaultOpen={Boolean(item.open)}>
                {item.a}
              </AnimatedAccordion>
            ))}
          </div>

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
