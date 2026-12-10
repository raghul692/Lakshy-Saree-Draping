import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { trackFirstPartyEvent } from '../../lib/analytics';

export default function PriceEstimator() {
  const navigate = useNavigate();
  const { savePrePleatingDraft, saveDrapingDraft } = useBooking();
  const { settings } = useSiteConfig();

  const fabricTiers = useMemo(
    () => [
      { id: 'standard', label: 'Soft Silk / Georgette', addPerSaree: 0 },
      { id: 'kanjeevaram', label: 'Heavy Zari Kanjeevaram', addPerSaree: Number(settings.heavy_zari_addon ?? 100) },
      { id: 'madisar', label: '9-Yard Madisar Fold', addPerSaree: Number(settings.madisar_addon ?? 500) },
    ],
    [settings.heavy_zari_addon, settings.madisar_addon]
  );

  const [mode, setMode] = useState('pre-pleating');
  const [sareeCount, setSareeCount] = useState(3);
  const [fabricTier, setFabricTier] = useState('standard');
  const [express12h, setExpress12h] = useState(false);

  const tier5Pct = Number(settings.discount_tier_5_pct ?? 10);
  const tier10Pct = Number(settings.discount_tier_10_pct ?? 15);
  const expPpFee = Number(settings.express_pre_pleating_fee ?? 150);
  const expDrFee = Number(settings.express_draping_fee ?? 1000);

  const calc = useMemo(() => {
    const tier = fabricTiers.find((t) => t.id === fabricTier) || fabricTiers[0];
    const baseRate =
      mode === 'pre-pleating'
        ? Number(settings.pre_pleating_rate ?? 350)
        : Number(settings.bridal_draping_rate ?? 3500);
    const additionalDrape = Number(settings.additional_drape_rate ?? 1200);
    const baseSubtotal =
      mode === 'pre-pleating'
        ? sareeCount * (baseRate + tier.addPerSaree)
        : baseRate + Math.max(0, sareeCount - 1) * additionalDrape + tier.addPerSaree;

    const discountPct = sareeCount >= 10 ? tier10Pct : sareeCount >= 5 ? tier5Pct : 0;
    const discountAmt = Math.round((baseSubtotal * discountPct) / 100);
    const expressFee = express12h ? (mode === 'pre-pleating' ? sareeCount * expPpFee : expDrFee) : 0;
    const total = Math.max(0, baseSubtotal - discountAmt + expressFee);

    return { tier, baseSubtotal, discountPct, discountAmt, expressFee, total };
  }, [mode, sareeCount, fabricTier, express12h, fabricTiers, settings, tier5Pct, tier10Pct, expPpFee, expDrFee]);

  const handleBookWithEstimate = () => {
    trackFirstPartyEvent(
      'price_estimator_used',
      {
        mode,
        tier: fabricTier,
        express: express12h ? 'yes' : 'no',
        saree_count_bucket: sareeCount >= 10 ? '10+' : sareeCount >= 5 ? '5-9' : '1-4',
      },
      mode
    );
    const note = `Estimated via calculator: ${sareeCount} ${
      mode === 'pre-pleating' ? (sareeCount === 1 ? 'saree' : 'sarees') : sareeCount === 1 ? 'drape' : 'drapes'
    }, ${calc.tier.label}${express12h ? ', 12h Express' : ''}${calc.discountPct ? `, ${calc.discountPct}% multi-saree tier` : ''} (~₹${calc.total.toLocaleString('en-IN')}).`;
    if (mode === 'pre-pleating') {
      savePrePleatingDraft({
        qty: sareeCount,
        turnaround: express12h ? '12h Express' : 'Standard 24-48h',
        fabrics: [{ fabric: calc.tier.label, handling: express12h ? '12h Express Priority' : 'Standard Care' }],
        notes: note,
      });
      navigate('/booking/pre-pleating/step-1');
    } else {
      saveDrapingDraft({
        peopleCount: String(sareeCount),
        drapeStyle: fabricTier === 'madisar' ? 'Madisar' : 'Bridal Muhurtham',
        notes: note,
      });
      navigate('/booking/draping/step-1');
    }
  };

  return (
    <section
      aria-labelledby="price-estimator-heading"
      className="bg-surface border border-antique-gold/50 rounded-lg p-6 md:p-8 flex flex-col gap-6 shadow-xs"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-outline pb-4">
        <div>
          <p className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text mb-1">
            Transparent Boutique Pricing
          </p>
          <h2 id="price-estimator-heading" className="font-display text-headline-lg text-on-surface">
            Interactive Price Estimator
          </h2>
          <p className="font-body text-body-sm text-on-surface-muted mt-1">
            Preview multi-saree trousseau discounts ({tier5Pct}% off 5+ sarees · {tier10Pct}% off 10+ sarees). Final quote is confirmed after fabric inspection.
          </p>
        </div>

        <div className="inline-flex rounded-md border border-outline-strong bg-surface-container p-1 self-start">
          {[
            ['pre-pleating', 'Pre-Pleating'],
            ['draping', 'Bridal & Group Draping'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={mode === key}
              onClick={() => setMode(key)}
              className={`min-h-[44px] px-4 rounded font-label text-label-md transition-colors ${
                mode === key ? 'bg-primary text-on-primary' : 'text-on-surface-muted hover:text-primary'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label htmlFor="saree-count-range" className="font-label text-label-md text-on-surface">
                {mode === 'pre-pleating' ? 'Number of Sarees' : 'Number of Drapes (Bride + Family)'}
              </label>
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease saree count"
                  onClick={() => setSareeCount((c) => Math.max(1, c - 1))}
                  className="min-w-[44px] min-h-[44px] rounded border border-outline-strong bg-surface hover:bg-surface-container font-mono"
                >
                  -
                </button>
                <span className="font-mono text-title-md text-primary min-w-[2.5rem] text-center tabular-nums">{sareeCount}</span>
                <button
                  type="button"
                  aria-label="Increase saree count"
                  onClick={() => setSareeCount((c) => Math.min(20, c + 1))}
                  className="min-w-[44px] min-h-[44px] rounded border border-outline-strong bg-surface hover:bg-surface-container font-mono"
                >
                  +
                </button>
              </div>
            </div>
            <input
              id="saree-count-range"
              type="range"
              min={1}
              max={20}
              value={sareeCount}
              aria-valuetext={`${sareeCount} ${mode === 'pre-pleating' ? 'sarees' : 'drapes'}`}
              onChange={(e) => setSareeCount(Number(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
            <div className="flex justify-between font-mono text-[11px] text-on-surface-muted">
              <span>1 {mode === 'pre-pleating' ? 'Saree' : 'Drape'}</span>
              <span>5+ ({tier5Pct}% Off)</span>
              <span>10+ ({tier10Pct}% Off)</span>
              <span>20</span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-label text-label-md text-on-surface">Fabric &amp; Fold Complexity</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {fabricTiers.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={fabricTier === t.id}
                  onClick={() => setFabricTier(t.id)}
                  className={`min-h-[44px] p-3 rounded border text-left transition-colors ${
                    fabricTier === t.id
                      ? 'bg-silk-warm border-antique-gold text-primary'
                      : 'bg-surface border-outline text-on-surface-muted hover:border-outline-strong'
                  }`}
                >
                  <span className="font-label text-label-md block text-on-surface">{t.label}</span>
                  <span className="font-mono text-label-sm text-antique-gold-text">
                    {t.addPerSaree === 0
                      ? 'Included'
                      : mode === 'pre-pleating'
                      ? `+₹${t.addPerSaree} / saree`
                      : `+₹${t.addPerSaree} session add-on`}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 p-3.5 rounded border border-outline bg-surface-container-low cursor-pointer">
            <div>
              <span className="font-label text-label-md text-on-surface block">12-Hour Express Priority</span>
              <span className="font-body text-body-sm text-on-surface-muted">
                Urgent Muhurtham / travel turnaround (+₹{mode === 'pre-pleating' ? `${expPpFee.toLocaleString('en-IN')} / saree` : expDrFee.toLocaleString('en-IN')})
              </span>
            </div>
            <input
              type="checkbox"
              checked={express12h}
              onChange={(e) => setExpress12h(e.target.checked)}
              className="w-5 h-5 rounded text-primary focus:ring-primary"
            />
          </label>
        </div>

        <div className="lg:col-span-5 bg-plum-deep text-on-primary rounded-lg p-6 flex flex-col gap-4 border border-antique-gold/40">
          <div className="flex items-center justify-between border-b border-antique-gold/25 pb-3">
            <span className="font-label text-label-sm uppercase tracking-widest text-antique-gold">
              Estimated Total
            </span>
            {calc.discountPct > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-gold-container text-on-gold-container font-label text-label-sm">
                {calc.discountPct}% Multi-Saree Savings
              </span>
            )}
          </div>

          <div className="flex flex-col gap-2 font-body text-body-sm text-on-primary/85 tabular-nums">
            <div className="flex justify-between">
              <span>
                {mode === 'pre-pleating'
                  ? `Base Service (${sareeCount} ${sareeCount === 1 ? 'saree' : 'sarees'})`
                  : `Bridal + ${Math.max(0, sareeCount - 1)} Additional ${sareeCount - 1 === 1 ? 'Drape' : 'Drapes'}`}
              </span>
              <span className="font-mono">₹{calc.baseSubtotal.toLocaleString('en-IN')}</span>
            </div>
            {calc.discountAmt > 0 && (
              <div className="flex justify-between text-gold-container">
                <span>Trousseau Tier Discount ({calc.discountPct}%)</span>
                <span className="font-mono">-₹{calc.discountAmt.toLocaleString('en-IN')}</span>
              </div>
            )}
            {calc.expressFee > 0 && (
              <div className="flex justify-between">
                <span>12h Express Priority</span>
                <span className="font-mono">+₹{calc.expressFee.toLocaleString('en-IN')}</span>
              </div>
            )}
          </div>

          <div className="border-t border-antique-gold/25 pt-3 flex items-baseline justify-between">
            <span className="font-label text-label-md uppercase text-on-primary/80">Approx. Quote</span>
            <span className="font-display text-display-md text-gold-container tabular-nums">
              ₹{calc.total.toLocaleString('en-IN')}
            </span>
          </div>

          <button
            type="button"
            onClick={handleBookWithEstimate}
            className="w-full min-h-[44px] px-5 py-2.5 rounded bg-gold-container text-on-gold-container font-label text-label-lg hover:opacity-95 inline-flex items-center justify-center gap-2"
          >
            <span>Book With This Estimate</span>
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span>
          </button>
        </div>
      </div>
    </section>
  );
}
