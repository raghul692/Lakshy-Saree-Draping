import React, { useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import BookingSummarySidebar from '../../components/booking/BookingSummarySidebar';
import TopProgressBar from '../../components/loaders/TopProgressBar';
import { focusFieldById, isValidSareeQty } from '../../lib/validation';

const FABRIC_PRESETS = [
  { label: 'Kanjeevaram Silk', note: 'Heavy zari border care' },
  { label: 'Banarasi Silk', note: 'Brocade & zari weave' },
  { label: 'Organza / Tissue', note: 'Delicate sheer fold' },
  { label: 'Soft Silk / Georgette', note: 'Lightweight fluid pleat' },
];

const FOLD_STYLES = ['Travel Box-Fold', 'Hanger / Ready-to-Wear', 'Custom Shoulder Width'];
const TURNAROUND_OPTIONS = ['Standard 24-48h', '12h Express'];

function stripFinishPrefix(raw = '') {
  return String(raw).replace(/^Finish:\s*[^·]+(?:\s*·\s*)?/i, '').trim();
}

export default function PrePleatingStep2() {
  const { ppDraft, savePrePleatingDraft } = useBooking();
  const { settings } = useSiteConfig();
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
  const [turnaround, setTurnaround] = useState(ppDraft.turnaround || 'Standard 24-48h');
  const [notes, setNotes] = useState(() => stripFinishPrefix(ppDraft.notes || ''));
  const [errMsg, setErrMsg] = useState('');

  const updateGroup = (idx, key, val) => {
    if (errMsg) setErrMsg('');
    setGroups((prev) => prev.map((g, i) => (i === idx ? { ...g, [key]: val } : g)));
  };

  const selectFabricPreset = (preset) => {
    if (errMsg) setErrMsg('');
    setGroups((prev) =>
      prev.map((g, i) =>
        i === 0 ? { fabric: preset.label, handling: g.handling || preset.note } : g
      )
    );
  };

  const addGroup = () => setGroups((prev) => [...prev, { fabric: '', handling: '' }]);
  const removeGroup = (idx) => {
    if (errMsg) setErrMsg('');
    setGroups((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (settings?.pause_new_bookings) return;
    const qtyValid = isValidSareeQty(qty, 25);
    const firstFabric = (groups[0]?.fabric || '').trim();
    const orphanHandlingIdx = groups.findIndex((g, idx) => idx > 0 && g.handling.trim() && !g.fabric.trim());

    if (!qtyValid) {
      setErrMsg('Please enter a whole number of sarees between 1 and 25.');
      focusFieldById('pp-qty');
      return;
    }
    if (!firstFabric) {
      setErrMsg('Please select or enter your primary saree fabric type.');
      focusFieldById('pp-fabric-0');
      return;
    }
    if (orphanHandlingIdx !== -1) {
      setErrMsg(`Please enter a fabric name for Saree Group ${orphanHandlingIdx + 1}, or remove it before continuing.`);
      focusFieldById(`pp-fabric-${orphanHandlingIdx}`);
      return;
    }

    setErrMsg('');
    savePrePleatingDraft({
      qty: Number(qty),
      foldStyle,
      turnaround,
      fabrics: groups
        .filter((g) => g.fabric.trim())
        .map((g) => ({
          fabric: g.fabric.trim(),
          handling: g.handling.trim(),
        })),
      notes: notes.trim(),
    });
    navigate('/booking/pre-pleating/step-3');
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface overflow-x-clip">
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>
      <TopProgressBar progress={50} />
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
              Select your saree fabric type, preferred fold finish, turnaround speed, and total saree count.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 flex flex-col gap-6">
              <nav aria-label="Booking progress" className="bg-surface border border-outline rounded-lg p-4">
                <ol className="grid grid-cols-4 gap-2 text-center">
                  <li className="flex flex-col items-center gap-1">
                    <Link
                      to="/booking/pre-pleating/step-1"
                      className="w-8 h-8 rounded-full font-mono text-mono-md flex items-center justify-center bg-primary text-on-primary hover:bg-secondary"
                      aria-label="Edit Step 1 Customer"
                    >
                      1
                    </Link>
                    <span className="font-label text-label-sm hidden sm:inline text-primary">Customer</span>
                  </li>
                  <li aria-current="step" className="flex flex-col items-center gap-1">
                    <span className="w-8 h-8 rounded-full font-mono text-mono-md flex items-center justify-center bg-primary text-on-primary ring-2 ring-antique-gold/50">
                      2
                    </span>
                    <span className="font-label text-label-sm hidden sm:inline text-primary font-semibold">Sarees</span>
                  </li>
                  <li className="flex flex-col items-center gap-1">
                    <span className="w-8 h-8 rounded-full font-mono text-mono-md flex items-center justify-center bg-surface-container text-on-surface-muted">
                      3
                    </span>
                    <span className="font-label text-label-sm hidden sm:inline text-on-surface-muted">Schedule</span>
                  </li>
                  <li className="flex flex-col items-center gap-1">
                    <span className="w-8 h-8 rounded-full font-mono text-mono-md flex items-center justify-center bg-surface-container text-on-surface-muted">
                      4
                    </span>
                    <span className="font-label text-label-sm hidden sm:inline text-on-surface-muted">Review</span>
                  </li>
                </ol>
              </nav>

              {errMsg && (
                <div role="alert" id="pp-qty-err" className="bg-error-container border border-error rounded-lg p-4 flex items-start gap-3">
                  <span className="material-symbols-outlined text-error shrink-0" aria-hidden="true">error</span>
                  <p className="font-body text-body-sm text-on-error-container">{errMsg}</p>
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
                    inputMode="numeric"
                    min="1"
                    max="25"
                    step="1"
                    required
                    aria-invalid={errMsg && !isValidSareeQty(qty, 25) ? 'true' : undefined}
                    aria-describedby={errMsg ? 'pp-qty-err' : undefined}
                    value={qty}
                    onChange={(e) => {
                      setQty(e.target.value);
                      if (errMsg) setErrMsg('');
                    }}
                    className="w-36 min-h-[44px] px-3.5 py-2.5 rounded bg-surface border border-outline-strong text-on-surface font-mono text-mono-md focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </label>

                <div className="flex flex-col gap-2">
                  <span className="font-label text-label-md text-on-surface">Quick-Select Primary Saree Fabric</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {FABRIC_PRESETS.map((preset) => {
                      const active = groups[0]?.fabric === preset.label;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          aria-pressed={active}
                          onClick={() => selectFabricPreset(preset)}
                          className={`min-h-[44px] p-3 rounded-lg border text-left transition-all ${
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

                <div className="flex flex-col gap-2">
                  <span className="font-label text-label-md text-on-surface">Preferred Finish &amp; Fold</span>
                  <div className="flex flex-wrap gap-2">
                    {FOLD_STYLES.map((style) => (
                      <button
                        key={style}
                        type="button"
                        aria-pressed={foldStyle === style}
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

                <div className="flex flex-col gap-2">
                  <span className="font-label text-label-md text-on-surface">Turnaround Speed</span>
                  <div className="flex flex-wrap gap-2">
                    {TURNAROUND_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        aria-pressed={turnaround === opt}
                        onClick={() => setTurnaround(opt)}
                        className={
                          turnaround === opt
                            ? 'min-h-[44px] px-4 rounded-full bg-primary text-on-primary font-label text-label-sm'
                            : 'min-h-[44px] px-4 rounded-full bg-surface border border-outline-strong text-on-surface-muted font-label text-label-sm hover:border-antique-gold'
                        }
                      >
                        {opt}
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
                          <span className="font-label text-label-sm text-on-surface">
                            Saree Fabric / Type {idx === 0 ? '*' : '(required if handling noted)'}
                          </span>
                          <input
                            id={`pp-fabric-${idx}`}
                            type="text"
                            required={idx === 0}
                            aria-invalid={errMsg && !g.fabric.trim() && (idx === 0 || g.handling.trim()) ? 'true' : undefined}
                            aria-describedby={errMsg ? 'pp-qty-err' : undefined}
                            value={g.fabric}
                            onChange={(e) => updateGroup(idx, 'fabric', e.target.value)}
                            placeholder={idx === 0 ? 'e.g., Kanjeevaram Silk, Organza' : 'e.g., Tissue Silk, Georgette'}
                            className="min-h-[44px] px-3 rounded bg-surface border border-outline-strong font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                          />
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-label-sm text-on-surface">Special Handling Requirements (optional)</span>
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
                    disabled={Boolean(settings.pause_new_bookings)}
                    className="min-h-[44px] px-6 py-2.5 inline-flex items-center justify-center rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {settings.pause_new_bookings ? 'Bookings Temporarily Paused' : 'Continue to Schedule & Handover'}
                  </button>
                </div>
              </form>
            </div>

            <BookingSummarySidebar
              mode="pre-pleating"
              collapsibleMobile
              liveOverrides={{ qty, foldStyle, turnaround }}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
