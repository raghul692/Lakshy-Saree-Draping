import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { trackFirstPartyEvent } from '../../lib/analytics';

export default function TrousseauBuilder() {
  const navigate = useNavigate();
  const { savePrePleatingDraft, saveDrapingDraft } = useBooking();
  const { settings } = useSiteConfig();

  const basePp = Number(settings.pre_pleating_rate ?? 350);
  const zariAdd = Number(settings.heavy_zari_addon ?? 100);
  const madisarAdd = Number(settings.madisar_addon ?? 500);
  const bridalRate = Number(settings.bridal_draping_rate ?? 3500);
  const tier5Pct = Number(settings.discount_tier_5_pct ?? 10);
  const tier10Pct = Number(settings.discount_tier_10_pct ?? 15);

  const CATALOG = useMemo(
    () => [
      {
        id: 'kanjeevaram',
        label: 'Kanjeevaram / Heavy Zari Pre-Pleat',
        sub: 'Zari-safe steam & travel box-fold',
        rate: basePp + zariAdd,
        kind: 'pre-pleating',
      },
      {
        id: 'banarasi',
        label: 'Banarasi / Tissue / Organza Pre-Pleat',
        sub: 'Delicate sheer fold & crisp pallu',
        rate: basePp + Math.round(zariAdd / 2),
        kind: 'pre-pleating',
      },
      {
        id: 'soft-silk',
        label: 'Soft Silk / Reception Saree Pre-Pleat',
        sub: 'Lightweight fluid pleats',
        rate: basePp,
        kind: 'pre-pleating',
      },
      {
        id: 'madisar',
        label: '9-Yard Madisar Pre-Pleating',
        sub: 'Traditional Iyer / Iyengar custom fold',
        rate: basePp + madisarAdd,
        kind: 'pre-pleating',
      },
      {
        id: 'bridal-drape',
        label: 'On-Site Muhurtham Bridal Draping',
        sub: 'Live venue draping & pin-setting',
        rate: bridalRate,
        kind: 'draping',
      },
    ],
    [basePp, zariAdd, madisarAdd, bridalRate]
  );

  const [counts, setCounts] = useState({
    kanjeevaram: 3,
    banarasi: 2,
    'soft-silk': 0,
    madisar: 0,
    'bridal-drape': 1,
  });

  const adjust = (id, delta) => {
    setCounts((prev) => ({
      ...prev,
      [id]: Math.max(0, Math.min(25, (prev[id] || 0) + delta)),
    }));
  };

  const resetBundle = () => {
    setCounts({
      kanjeevaram: 0,
      banarasi: 0,
      'soft-silk': 0,
      madisar: 0,
      'bridal-drape': 0,
    });
  };

  const summary = useMemo(() => {
    let prePleatCount = 0;
    let prePleatSubtotal = 0;
    let drapingCount = 0;
    let drapingSubtotal = 0;
    const lines = [];

    CATALOG.forEach((item) => {
      const q = counts[item.id] || 0;
      if (!q) return;
      const lineTotal = q * item.rate;
      lines.push({ ...item, qty: q, lineTotal });
      if (item.kind === 'pre-pleating') {
        prePleatCount += q;
        prePleatSubtotal += lineTotal;
      } else {
        drapingCount += q;
        drapingSubtotal += lineTotal;
      }
    });

    const discountPct = prePleatCount >= 10 ? tier10Pct : prePleatCount >= 5 ? tier5Pct : 0;
    const discountAmt = Math.round((prePleatSubtotal * discountPct) / 100);
    const grandTotal = Math.max(0, prePleatSubtotal - discountAmt + drapingSubtotal);

    return {
      lines,
      prePleatCount,
      drapingCount,
      prePleatSubtotal,
      drapingSubtotal,
      discountPct,
      discountAmt,
      grandTotal,
    };
  }, [CATALOG, counts, tier5Pct, tier10Pct]);

  const handleBookBundle = () => {
    if (!summary.lines.length) return;
    trackFirstPartyEvent('bundle_builder_used', {
      mode: summary.prePleatCount > 0 ? 'pre-pleating' : 'draping',
      saree_count_bucket: summary.prePleatCount >= 10 ? '10+' : summary.prePleatCount >= 5 ? '5-9' : '1-4',
    });
    const breakdownText = summary.lines
      .map((l) => `${l.qty}x ${l.label} (₹${l.lineTotal.toLocaleString('en-IN')})`)
      .join(' · ');
    const note = `Trousseau Bundle: ${breakdownText}${
      summary.discountPct ? ` · ${summary.discountPct}% Multi-Saree Discount (-₹${summary.discountAmt.toLocaleString('en-IN')})` : ''
    } · Est. Total ₹${summary.grandTotal.toLocaleString('en-IN')}`;

    if (summary.prePleatCount > 0) {
      savePrePleatingDraft({
        qty: summary.prePleatCount,
        foldStyle: 'Travel Box-Fold',
        fabrics: summary.lines
          .filter((l) => l.kind === 'pre-pleating')
          .map((l) => ({ fabric: l.label, handling: `${l.qty} sarees` })),
        notes: note,
      });
      if (summary.drapingCount > 0) {
        saveDrapingDraft({
          peopleCount: String(summary.drapingCount),
          notes: note,
        });
      }
      navigate('/booking/pre-pleating/step-1');
    } else {
      saveDrapingDraft({
        peopleCount: String(summary.drapingCount),
        notes: note,
      });
      navigate('/booking/draping/step-1');
    }
  };

  return (
    <section
      aria-labelledby="trousseau-builder-heading"
      className="bg-surface border border-antique-gold/55 rounded-lg p-6 md:p-8 flex flex-col gap-6 shadow-xs"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-outline pb-4">
        <div>
          <p className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text mb-1">
            Custom Wedding Bundle
          </p>
          <h2 id="trousseau-builder-heading" className="font-display text-headline-lg text-on-surface">
            Bridal Trousseau Bundle Builder
          </h2>
          <p className="font-body text-body-sm text-on-surface-muted mt-1">
            Mix and match your Muhurtham, reception, and heirloom silks. Auto-unlocks {tier5Pct}% off on 5+ sarees &amp; {tier10Pct}% off on 10+ sarees.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          {summary.discountPct > 0 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">sell</span>
              {summary.discountPct}% Trousseau Tier Applied
            </span>
          )}
          {summary.lines.length > 0 && (
            <button
              type="button"
              onClick={resetBundle}
              className="min-h-[44px] px-3.5 rounded border border-outline-strong bg-surface text-on-surface-muted hover:text-primary font-label text-label-sm"
            >
              Clear Bundle
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 flex flex-col gap-3">
          {CATALOG.map((item) => {
            const q = counts[item.id] || 0;
            return (
              <div
                key={item.id}
                className={`rounded-lg border p-4 flex items-center justify-between gap-4 transition-colors ${
                  q > 0 ? 'bg-silk-warm/40 border-antique-gold/60' : 'bg-surface-container-low border-outline'
                }`}
              >
                <div className="min-w-0">
                  <p className="font-title text-title-md text-on-surface">{item.label}</p>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    {item.sub} · <span className="font-mono text-primary">₹{item.rate.toLocaleString('en-IN')}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    aria-label={`Decrease ${item.label}`}
                    onClick={() => adjust(item.id, -1)}
                    disabled={q === 0}
                    className="min-w-[44px] min-h-[44px] rounded border border-outline-strong bg-surface text-primary font-mono flex items-center justify-center hover:bg-surface-container disabled:opacity-40"
                  >
                    −
                  </button>
                  <span className="w-7 text-center font-mono text-title-md text-on-surface tabular-nums">
                    {q}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase ${item.label}`}
                    onClick={() => adjust(item.id, 1)}
                    className="min-w-[44px] min-h-[44px] rounded border border-outline-strong bg-surface text-primary font-mono flex items-center justify-center hover:bg-surface-container"
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="lg:col-span-5 bg-plum-deep text-on-primary border border-antique-gold/50 rounded-lg p-6 flex flex-col gap-4">
          <div className="border-b border-antique-gold/30 pb-3">
            <span className="font-label text-[11px] uppercase tracking-[0.18em] text-antique-gold block">
              Your Trousseau Summary
            </span>
            <p className="font-display text-headline-md text-gold-container mt-0.5">
              {summary.prePleatCount} Pre-Pleats · {summary.drapingCount} Live Draping
            </p>
          </div>

          {summary.lines.length === 0 ? (
            <p className="font-body text-body-sm text-on-primary/75 py-4">
              Add sarees or draping sessions on the left to build your personalized bridal bundle.
            </p>
          ) : (
            <ul className="flex flex-col gap-2 text-body-sm">
              {summary.lines.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-2">
                  <span className="text-on-primary/85 truncate">
                    {l.qty} × {l.label}
                  </span>
                  <span className="font-mono text-gold-container shrink-0">
                    ₹{l.lineTotal.toLocaleString('en-IN')}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {summary.discountAmt > 0 && (
            <div className="flex items-center justify-between text-body-sm text-antique-gold border-t border-antique-gold/25 pt-2">
              <span>Multi-Saree Tier Savings ({summary.discountPct}%)</span>
              <span className="font-mono">−₹{summary.discountAmt.toLocaleString('en-IN')}</span>
            </div>
          )}

          <div className="flex items-baseline justify-between border-t border-antique-gold/35 pt-3">
            <span className="font-label text-label-md uppercase tracking-wider text-on-primary/80">
              Estimated Bundle
            </span>
            <span className="font-mono text-headline-lg text-gold-container tabular-nums">
              ₹{summary.grandTotal.toLocaleString('en-IN')}
            </span>
          </div>

          <button
            type="button"
            disabled={summary.lines.length === 0}
            onClick={handleBookBundle}
            className="btn-sheen relative w-full min-h-[48px] px-6 py-3 rounded bg-antique-gold text-plum-deep font-label text-label-lg font-semibold hover:bg-gold-container transition-colors disabled:opacity-50"
          >
            {summary.prePleatCount > 0 ? 'Start Pre-Pleating Request' : 'Start Bridal Draping Request'}
          </button>
          {summary.prePleatCount > 0 && summary.drapingCount > 0 && (
            <p className="font-body text-[12px] text-on-primary/80 text-center">
              Includes both pre-pleating and live draping notes. Your pre-pleating request opens first, and our team coordinates your live draping session together.
            </p>
          )}
        </aside>
      </div>
    </section>
  );
}
