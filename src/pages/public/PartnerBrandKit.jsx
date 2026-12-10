import React, { useState } from 'react';
import PublicLayout from '../../components/layout/PublicLayout';
import Breadcrumb from '../../components/common/Breadcrumb';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import usePageMeta from '../../hooks/usePageMeta';

const BRAND_COLORS = [
  { name: 'Deep Plum', hex: '#632C43', textClass: 'text-white' },
  { name: 'Antique Gold', hex: '#B79A68', textClass: 'text-plum-deep' },
  { name: 'Warm Ivory', hex: '#F8F5EF', textClass: 'text-on-surface border border-outline' },
  { name: 'Atelier Plum Deep', hex: '#380820', textClass: 'text-gold-container' },
];

const STUDIO_BIO =
  'Lakshy Saree Draping — Bespoke saree pre-pleating, travel box-folding, and serene on-site bridal & Muhurtham draping across Chengalpattu, Kanchipuram, and Chennai, led by Mrs. Poonguzhali.';

export default function PartnerBrandKit() {
  usePageMeta({
    title: 'Wedding Planner & MUA Partner Kit | Lakshy Saree Draping',
    description:
      'Download official Lakshy Saree Draping logo assets, brand color palette, and generate instant WhatsApp bride referral links.',
  });

  const { settings } = useSiteConfig();
  const { showToast } = useToast();
  const [partnerName, setPartnerName] = useState('');
  const [brideDate, setBrideDate] = useState('');

  const waNum = String(settings.studio_whatsapp || '918946092718').replace(/\D/g, '') || '918946092718';
  const referralMsg = `Namaste Mrs. Poonguzhali! This is ${partnerName.trim() || 'a Wedding Partner / MUA'} referring a bride${
    brideDate ? ` for ${brideDate}` : ''
  }. Please share slot availability.`;
  const referralHref = `https://wa.me/${waNum}?text=${encodeURIComponent(referralMsg)}`;

  const copyText = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${label} copied to clipboard`);
    } catch {
      showToast(`Copy failed — please copy manually`, 'info');
    }
  };

  return (
    <PublicLayout>
      <div className="py-12 md:py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto flex flex-col gap-8">
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Partner & Brand Kit' }]} />

        <div className="max-w-2xl">
          <p className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text mb-2">
            Makeup Artists &amp; Wedding Planners
          </p>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface">
            Partner Concierge &amp; Brand Kit
          </h1>
          <p className="font-body text-body-md text-on-surface-muted mt-2">
            Collaborate seamlessly on early-morning Muhurthams. Download our studio crest, copy brand details, or refer a bride directly on WhatsApp.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Logo Assets */}
          <section className="lg:col-span-6 bg-surface border border-outline rounded-lg p-6 flex flex-col gap-5">
            <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-2.5">
              Official Studio Logo Assets
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-lg border border-outline bg-plum-deep p-5 flex flex-col items-center gap-3">
                <img
                  src="/assets/logo/lakshy-logo-mark.png"
                  alt="Lakshy Saree Draping Crest Mark"
                  className="w-20 h-20 object-contain"
                />
                <a
                  href="/assets/logo/lakshy-logo-mark.png"
                  download="lakshy-logo-mark.png"
                  className="min-h-[44px] px-3.5 rounded bg-antique-gold text-plum-deep font-label text-label-sm inline-flex items-center gap-1.5 hover:bg-gold-container"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">download</span>
                  <span>Download Crest PNG</span>
                </a>
              </div>
              <div className="rounded-lg border border-outline bg-surface-container-low p-5 flex flex-col items-center gap-3">
                <img
                  src="/assets/logo/lakshy-logo-transparent.webp"
                  alt="Lakshy Saree Draping Transparent Crest"
                  className="w-20 h-20 object-contain"
                />
                <a
                  href="/assets/logo/lakshy-logo-full.png"
                  download="lakshy-logo-full.png"
                  className="min-h-[44px] px-3.5 rounded border border-antique-gold bg-surface text-primary font-label text-label-sm inline-flex items-center gap-1.5 hover:bg-silk-warm"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">download</span>
                  <span>Download Full PNG</span>
                </a>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <span className="font-label text-label-sm text-on-surface">Official Studio Bio</span>
              <p className="font-body text-body-sm text-on-surface-muted bg-surface-container-low border border-outline rounded p-3">
                {STUDIO_BIO}
              </p>
              <button
                type="button"
                onClick={() => copyText(STUDIO_BIO, 'Studio bio')}
                className="self-start min-h-[44px] px-3.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-sm inline-flex items-center gap-1.5 hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">content_copy</span>
                <span>Copy Studio Bio</span>
              </button>
            </div>
          </section>

          {/* Brand Swatches + Refer a Bride */}
          <div className="lg:col-span-6 flex flex-col gap-6">
            <section className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-4">
              <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-2.5">
                Brand Color Palette
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {BRAND_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => copyText(c.hex, `${c.name} (${c.hex})`)}
                    className={`rounded-lg p-3 text-left flex flex-col justify-end min-h-[84px] transition-transform hover:-translate-y-0.5 ${c.textClass}`}
                    style={{ backgroundColor: c.hex }}
                  >
                    <span className="font-label text-[11px] font-semibold block">{c.name} </span>
                    <span className="font-mono text-[11px] opacity-90">{c.hex}</span>
                    <span className="sr-only"> - click to copy color code</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="bg-plum-deep text-on-primary border border-antique-gold/50 rounded-lg p-6 flex flex-col gap-4">
              <h2 className="font-headline text-headline-md text-gold-container">
                Refer a Bride via WhatsApp
              </h2>
              <p className="font-body text-body-sm text-on-primary/80">
                Coordinating a bridal Muhurtham or bridesmaid group? Generate an instant WhatsApp intro directly to Mrs. Poonguzhali.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-gold-container">Your Studio / MUA Name</span>
                  <input
                    type="text"
                    value={partnerName}
                    onChange={(e) => setPartnerName(e.target.value)}
                    placeholder="e.g., Divya Bridal Studio"
                    className="min-h-[44px] px-3 rounded bg-surface text-on-surface border border-antique-gold/50 text-body-sm"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-gold-container">Event Date (Optional)</span>
                  <input
                    type="date"
                    value={brideDate}
                    onChange={(e) => setBrideDate(e.target.value)}
                    className="min-h-[44px] px-3 rounded bg-surface text-on-surface border border-antique-gold/50 font-mono text-body-sm"
                  />
                </label>
              </div>
              <a
                href={referralHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-5 py-2.5 rounded bg-antique-gold text-plum-deep font-label text-label-lg font-semibold inline-flex items-center justify-center gap-2 hover:bg-gold-container"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chat</span>
                <span>Refer a Bride via WhatsApp</span>
              </a>
            </section>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
