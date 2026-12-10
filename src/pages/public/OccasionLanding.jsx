import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import Breadcrumb from '../../components/common/Breadcrumb';
import BoutiqueImage from '../../components/common/BoutiqueImage';
import { useBooking } from '../../context/BookingContext';
import usePageMeta from '../../hooks/usePageMeta';

const OCCASIONS = {
  'bridal-muhurtham': {
    eyebrow: 'Signature Muhurtham Atelier',
    title: 'Bridal Muhurtham Saree Draping',
    subtitle:
      'Serene, early-morning on-site draping calibrated for heirloom Kanjeevaram silks, temple jewelry placement, and 12+ hour ceremony poise.',
    image: '/assets/images/bridal-kanjeevaram-pallu.webp',
    alt: 'Bright red and gold Kanjeevaram bridal Muhurtham saree drape',
    serviceMode: 'draping',
    drapeStyle: 'Bridal Muhurtham',
    eventType: 'Wedding',
    ctaLabel: 'Book This Occasion →',
    highlights: [
      { icon: 'shield', title: 'Zero-Damage Micro-Pinning', desc: 'Concealed pins protect heavy gold zari borders from snags.' },
      { icon: 'auto_awesome', title: 'Temple Jewelry & Oddiyanam Alignment', desc: 'Shoulder pallu width calibrated so harams and waistbands sit seamlessly.' },
      { icon: 'schedule', title: '4:00 AM+ Early Muhurtham Ready', desc: 'Punctual venue arrival across Chengalpattu, Kanchipuram & Chennai.' },
    ],
    faqs: [
      { q: 'How early should I book my Muhurtham draping slot?', a: 'We recommend booking 3–6 weeks ahead for auspicious Muhurtham dates, as morning slots fill quickly.' },
      { q: 'Can you also pre-pleat my Kanjeevaram before the wedding?', a: 'Yes! Pairing pre-pleating with on-site draping guarantees crisp pleats and faster dressing on the wedding morning.' },
    ],
  },
  'reception-styling': {
    eyebrow: 'Evening Couture & Spotlight Fall',
    title: 'Reception & Sangeet Saree Styling',
    subtitle:
      'Effortless floating pallus, sculpted pastel organza drapes, and modern mermaid/can-can silhouettes designed for reception photography.',
    image: '/assets/images/pastel-organza-reception.webp',
    alt: 'Pastel organza reception saree with floating pallu',
    serviceMode: 'draping',
    drapeStyle: 'Floating Pallu',
    eventType: 'Reception',
    ctaLabel: 'Book This Occasion →',
    highlights: [
      { icon: 'auto_awesome', title: 'Sculpted Floating Pallu', desc: 'Controlled shoulder pinning with graceful arm drape for stage entrances.' },
      { icon: 'verified', title: 'Organza, Tissue & Banarasi Care', desc: 'Delicate pressing and invisible waist tucks for sheer and lightweight weaves.' },
      { icon: 'timer', title: 'Rapid Outfit-Change Support', desc: 'Timed cleanly with your makeup artist for smooth reception transitions.' },
    ],
    faqs: [
      { q: 'Do you drape pastel tissue and organza sarees?', a: 'Yes, we specialize in sheer organza, tissue, and Banarasi weaves with concealed micro-pinning.' },
      { q: 'Can I book both Muhurtham and Reception in one enquiry?', a: 'Yes—Step 3 of the Draping form lets you add multiple wedding sessions cleanly.' },
    ],
  },
  'bridesmaid-group-draping': {
    eyebrow: 'Family & Trousseau Coordination',
    title: 'Bridesmaid & Family Group Draping',
    subtitle:
      'Synchronized pleat heights, uniform pallu falls, and pre-pleated travel box-folds for sisters, bridesmaids, and wedding guests.',
    image: '/assets/images/wedding-guest-silk-collection.webp',
    alt: 'Coordinated silk sarees draped for bridesmaids and wedding family',
    serviceMode: 'pre-pleating',
    drapeStyle: 'Classic Pleated',
    eventType: 'Wedding',
    ctaLabel: 'Book This Occasion →',
    highlights: [
      { icon: 'people', title: 'Uniform Group Aesthetic', desc: 'Matched pallu widths and neat pleats for cohesive family portraits.' },
      { icon: 'sell', title: '5+ & 10+ Trousseau Tier Savings', desc: 'Automatic multi-saree discounts when pre-pleating family bundles.' },
      { icon: 'inventory_2', title: '3-Minute Ready Box-Folds', desc: 'Guests can step into pre-pleated sarees in minutes without waiting for a draper.' },
    ],
    faqs: [
      { q: 'Is pre-pleating better for outstation bridesmaids?', a: 'Yes! Pre-pleated, box-folded sarees travel flat in suitcases and take under 3 minutes to wear.' },
      { q: 'Do you offer on-site group draping for 4–10 family members?', a: 'Yes, we support both on-site group draping and bulk pre-pleating.' },
    ],
  },
};

export default function OccasionLanding({ occasionKey = 'bridal-muhurtham' }) {
  const navigate = useNavigate();
  const { saveDrapingDraft, savePrePleatingDraft, ppDraft, drDraft } = useBooking();
  const occ = OCCASIONS[occasionKey] || OCCASIONS['bridal-muhurtham'];

  usePageMeta({
    title: `${occ.title} | Lakshy Saree Draping`,
    description: occ.subtitle,
  });

  const handleBookOccasion = () => {
    const tag = `Occasion Page: ${occ.title}`;
    if (occ.serviceMode === 'pre-pleating') {
      const existingNotes = String(ppDraft?.notes || '').trim();
      const nextNotes = existingNotes && !existingNotes.includes(tag) ? `${existingNotes} · ${tag}` : existingNotes || tag;
      savePrePleatingDraft({
        qty: ppDraft?.qty || 5,
        foldStyle: ppDraft?.foldStyle || 'Travel Box-Fold',
        notes: nextNotes,
      });
      navigate('/booking/pre-pleating/step-1');
    } else {
      const existingNotes = String(drDraft?.notes || '').trim();
      const nextNotes = existingNotes && !existingNotes.includes(tag) ? `${existingNotes} · ${tag}` : existingNotes || tag;
      saveDrapingDraft({
        service: 'Bridal & Event Draping',
        serviceMode: 'draping',
        eventType: occ.eventType,
        drapeStyle: occ.drapeStyle,
        notes: nextNotes,
      });
      navigate('/booking/draping/step-1');
    }
  };

  return (
    <PublicLayout showMobileCta>
      <section className="bg-surface border-b border-outline py-10 md:py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto flex flex-col gap-6">
          <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Occasions' }, { label: occ.title }]} />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 flex flex-col gap-5">
              <p className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text">
                {occ.eyebrow}
              </p>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface">
                {occ.title}
              </h1>
              <p className="font-body text-body-lg text-on-surface-muted">{occ.subtitle}</p>
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleBookOccasion}
                  className="btn-sheen relative min-h-[46px] px-6 py-3 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary"
                >
                  {occ.ctaLabel}
                </button>
                <Link
                  to="/gallery"
                  className="min-h-[46px] px-6 py-3 rounded border border-antique-gold bg-surface text-primary font-label text-label-lg hover:bg-silk-warm inline-flex items-center"
                >
                  View Lookbook
                </Link>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="aspect-[4/3] rounded-lg overflow-hidden border border-antique-gold/60 bg-surface-container">
                <BoutiqueImage src={occ.image} alt={occ.alt} loading="eager" className="w-full h-full object-cover" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 md:py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto flex flex-col gap-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {occ.highlights.map((h) => (
            <article key={h.title} className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-2">
              <span className="material-symbols-outlined text-primary text-headline-md" aria-hidden="true">{h.icon || 'verified'}</span>
              <h2 className="font-headline text-headline-sm text-on-surface">{h.title}</h2>
              <p className="font-body text-body-sm text-on-surface-muted">{h.desc}</p>
            </article>
          ))}
        </div>

        <div className="bg-silk-warm/50 border border-outline rounded-lg p-6 md:p-8 flex flex-col gap-4">
          <h2 className="font-headline text-headline-md text-on-surface">Occasion FAQs</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {occ.faqs.map((f) => (
              <div key={f.q} className="bg-surface border border-outline rounded-md p-4">
                <h3 className="font-title text-title-md text-on-surface mb-1">{f.q}</h3>
                <p className="font-body text-body-sm text-on-surface-muted">{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
