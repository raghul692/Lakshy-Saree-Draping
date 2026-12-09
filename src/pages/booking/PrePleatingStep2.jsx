import React, { useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import BookingSummarySidebar from '../../components/booking/BookingSummarySidebar';
import { focusFieldById, isValidSareeQty } from '../../lib/validation';

const FABRIC_PRESETS = [
  { label: 'Kanjeevaram Silk', note: 'Heavy zari border care' },
  { label: 'Banarasi Silk', note: 'Brocade & zari weave' },
  { label: 'Organza / Tissue', note: 'Delicate sheer fold' },
  { label: 'Soft Silk / Georgette', note: 'Lightweight fluid pleat' },
];

const FOLD_STYLES = ['Travel Box-Fold', 'Hanger / Ready-to-Wear', 'Custom Shoulder Width'];

export default function PrePleatingStep2() {
  const { ppDraft, savePrePleatingDraft } = useBooking();
  const navigate = useNavigate();

  if (!ppDraft?.name) {
    return <Navigate to="/booking/pre-pleating/step-1" replace />;
  }

  const initialGroups =
    ppDraft.fabrics && ppDraft.fabrics.length
      ? ppDraft.fabrics
      : [{ fabric: '', handling: '' }];

  const [qty, setQty] = useState(ppDraft.qty || 1);
  const [groups, setGroups] = useState(initialGroups);
  const [foldStyle, setFoldStyle] = useState(ppDraft.foldStyle || 'Travel Box-Fold');
  const [notes, setNotes] = useState(ppDraft.notes || '');
  const [err, setErr] = useState(false);

  const updateGroup = (idx, key, val) => {
    setGroups((prev) => prev.map((g, i) => (i === idx ? { ...g, [key]: val } : g)));
  };

  const selectFabricPreset = (preset) => {
    setGroups((prev) =>
      prev.map((g, i) =>
        i === 0 ? { fabric: preset.label, handling: g.handling || preset.note } : g
      )
    );
  };

  const addGroup = () => setGroups((prev) => [...prev, { fabric: '', handling: '' }]);
  const removeGroup = (idx) => setGroups((prev) => prev.filter((_, i) => i !== idx));

  const handleSubmit = (e) => {
    e.preventDefault();
    const qtyValid = isValidSareeQty(qty, 25);
    const firstFabric = (groups[0]?.fabric || '').trim();
    const valid = qtyValid && Boolean(firstFabric);
    setErr(!valid);
    if (!valid) {
      focusFieldById(!qtyValid ? 'pp-qty' : 'pp-fabric-0');
      return;
    }
    savePrePleatingDraft({
      qty: Number(qty),
      foldStyle,
      fabrics: groups.filter((g) => g.fabric.trim()).map((g) => ({
        fabric: g.fabric.trim(),
        handling: g.handling.trim(),
      })),
      notes: [foldStyle ? `Finish: ${foldStyle}` : '', notes.trim()].filter(Boolean).join(' · '),
    });
    navigate('/booking/pre-pleating/step-3');
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface overflow-x-clip">
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>
      <header className="sticky top-0 z-40 bg-surface border-b border-antique-gold/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/booking/pre-pleating/step-1" className="inline-flex items-center gap-1.5 min-h-[44px] font-label text-label-lg text-primary hover:text-secondary">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
            <span>Back</span>
          </Link>
          <span className="font-display text-headline-md text-primary">Lakshy Saree Draping</span>
        </div>
      </header>

      <main id="main-content" className="flex-1 py-8 md:py-12 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col gap-8">
          <div>
            <p className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text mb-1">
              Pre-Pleating Concierge · Step 2 of 4
            </p>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface mb-2">Saree Details</h1>
            <p className="font-body text-body-md text-on-surface-muted">
              Select your saree fabric type, preferred finish, and total saree count.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 flex flex-col gap-6">
              <nav aria-label="Booking progress" className="bg-surface border border-outline rounded-lg p-4">
                <ol className="grid grid-cols-4 gap-2 text-center">
                  {[
                    ['1', 'Customer', true],
                    ['2', 'Sarees', true],
                    ['3', 'Schedule', false],
                    ['4', 'Review', false],
                  ].map(([num, label, active]) => (
                    <li key={num} className="flex flex-col items-center gap-1">
                      <span
                        className={`w-8 h-8 rounded-full font-mono text-mono-md flex items-center justify-center ${
                          active ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface-muted'
                        }`}
                      >
                        {num}
                      </span>
                      <span className={`font-label text-label-sm hidden sm:inline ${active ? 'text-primary' : 'text-on-surface-muted'}`}>
                        {label}
                      </span>
                    </li>
                  ))}
                </ol>
              </nav>

              {err && (
                <div role="alert" id="pp-qty-err" className="bg-error-container border border-error rounded-lg p-4 flex items-start gap-3">
                  <span className="material-symbols-outlined text-error shrink-0" aria-hidden="true">error</span>
                  <p className="font-body text-body-sm text-on-error-container">
                    Please enter a whole number of sarees between 1 and 25, and select or enter a primary fabric type.
                  </p>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="bg-surface border border-outline rounded-lg p-6 md:p-8 flex flex-col gap-6">
                <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-3">
                  Saree Quantity &amp; Fabric Selection
                </h2>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">Total Number of Sarees (1 to 25) *</span>
                  <input
                    id="pp-qty"
                    type="number"
                    min="1"
                    max="25"
                    step="1"
                    required
                    aria-invalid={err && !isValidSareeQty(qty, 25) ? 'true' : undefined}
                    aria-describedby={err ? 'pp-qty-err' : undefined}
                    value={qty}
                    onChange={(e) => {
                      setQty(e.target.value);
                      if (err) setErr(false);
                    }}
                    className="w-36 min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </label>

                {/* Visual Fabric Quick-Select Cards */}
                <div className="flex flex-col gap-2">
                  <span className="font-label text-label-md text-on-surface">Quick-Select Primary Saree Fabric</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {FABRIC_PRESETS.map((preset) => {
                      const active = groups[0]?.fabric === preset.label;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => selectFabricPreset(preset)}
                          className={`p-3 rounded-lg border text-left transition-all ${
                            active
                              ? 'border-primary bg-primary-container/35'
                              : 'border-outline bg-silk-warm/40 hover:border-antique-gold'
                          }`}
                        >
                          <span className="font-title text-body-md text-on-surface block">{preset.label}</span>
                          <span className="font-body text-body-sm text-on-surface-muted">{preset.note}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Finish / Fold Preference Pills */}
                <div className="flex flex-col gap-2">
                  <span className="font-label text-label-md text-on-surface">Preferred Finish &amp; Fold</span>
                  <div className="flex flex-wrap gap-2">
                    {FOLD_STYLES.map((style) => (
                      <button
                        key={style}
                        type="button"
                        onClick={() => setFoldStyle(style)}
                        className={
                          foldStyle === style
                            ? 'min-h-[44px] px-4 rounded-full bg-primary text-on-primary font-label text-label-sm'
                            : 'min-h-[44px] px-4 rounded-full bg-surface border border-outline-strong text-on-surface-muted font-label text-label-sm hover:border-antique-gold'
                        }
                      >
                        {style}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-4">
                  {groups.map((g, idx) => (
                    <div key={idx} className="bg-surface-container-low border border-outline rounded-lg p-4 flex flex-col gap-4">
                      <div className="flex items-center justify-between">
                        <span className="font-label text-label-md text-primary">Saree Group {idx + 1}</span>
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => removeGroup(idx)}
                            className="min-h-[44px] px-2 inline-flex items-center font-label text-label-sm text-error hover:underline"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-label-sm text-on-surface">Saree Fabric / Type *</span>
                          <input
                            id={idx === 0 ? 'pp-fabric-0' : undefined}
                            type="text"
                            required={idx === 0}
                            aria-invalid={err && idx === 0 && !g.fabric.trim() ? 'true' : undefined}
                            aria-describedby={err && idx === 0 ? 'pp-qty-err' : undefined}
                            value={g.fabric}
                            onChange={(e) => updateGroup(idx, 'fabric', e.target.value)}
                            placeholder={idx === 0 ? 'e.g., Kanjeevaram Silk, Organza' : 'e.g., Tissue Silk, Georgette'}
                            className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                          />
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-label-sm text-on-surface">Special Handling Requirements</span>
                          <input
                            type="text"
                            value={g.handling}
                            onChange={(e) => updateGroup(idx, 'handling', e.target.value)}
                            placeholder={idx === 0 ? 'e.g., Delicate zari border, box folding' : 'e.g., Heavy embroidery, box fold'}
                            className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={addGroup}
                  className="self-start inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded border border-antique-gold bg-surface text-primary font-label text-label-md hover:bg-surface-container"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">add</span>
                  <span>Add Another Saree Detail</span>
                </button>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">Additional Pleating Instructions (optional)</span>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Preferred shoulder pallu width, height considerations, or travel box-folding preferences"
                    className="w-full px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </label>

                <div className="pt-4 border-t border-outline flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <Link
                    to="/booking/pre-pleating/step-1"
                    className="min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center rounded border border-outline-strong bg-surface text-primary font-label text-label-lg hover:bg-surface-container"
                  >
                    Back
                  </Link>
                  <button
                    type="submit"
                    className="min-h-[44px] px-6 py-2.5 inline-flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary"
                  >
                    Continue to Schedule &amp; Handover
                  </button>
                </div>
              </form>
            </div>

            <BookingSummarySidebar mode="pre-pleating" liveOverrides={{ qty, foldStyle }} />
          </div>
        </div>
      </main>
    </div>
  );
}
