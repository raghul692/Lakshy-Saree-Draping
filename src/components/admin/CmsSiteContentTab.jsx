import React, { useState, useEffect } from 'react';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';

const FAQ_CATEGORIES = [
  ['booking', 'Booking Process'],
  ['prepleating', 'Pre-Pleating'],
  ['draping', 'Bridal & Events'],
];

export default function CmsSiteContentTab() {
  const { contentBlocks, faqs, updateContentBlocks, saveFaq, deleteFaq, reorderFaqs } = useSiteConfig();
  const { showToast } = useToast();

  const [heroForm, setHeroForm] = useState(contentBlocks.hero);
  const [guaranteeForm, setGuaranteeForm] = useState(contentBlocks.guarantee);
  const [aboutForm, setAboutForm] = useState(contentBlocks.about);
  const [servicesForm, setServicesForm] = useState(contentBlocks.services);
  const [savingSection, setSavingSection] = useState('');

  // FAQ state
  const [faqCategory, setFaqCategory] = useState('booking');
  const [faqQuestion, setFaqQuestion] = useState('');
  const [faqAnswer, setFaqAnswer] = useState('');
  const [editingFaq, setEditingFaq] = useState(null);
  const [faqBusy, setFaqBusy] = useState(false);
  const [dragIdx, setDragIdx] = useState(null);

  useEffect(() => {
    setHeroForm(contentBlocks.hero);
    setGuaranteeForm(contentBlocks.guarantee);
    setAboutForm(contentBlocks.about);
    setServicesForm(contentBlocks.services);
  }, [contentBlocks]);

  const handleSaveBlock = async (sectionKey, payload, label) => {
    setSavingSection(sectionKey);
    const res = await updateContentBlocks(sectionKey, payload);
    setSavingSection('');
    if (res.ok) showToast(`${label} updated live!`, 'success');
    else showToast(res.error || `Could not save ${label}`, 'error');
  };

  const handleFaqSubmit = async (e) => {
    e.preventDefault();
    if (!faqQuestion.trim() || !faqAnswer.trim()) {
      showToast('Enter both a FAQ question and answer.', 'error');
      return;
    }
    setFaqBusy(true);
    const res = await saveFaq({
      id: editingFaq?.id,
      category: faqCategory,
      question: faqQuestion,
      answer: faqAnswer,
      sort_order: editingFaq?.sort_order ?? (faqs?.length || 0) + 1,
      is_published: editingFaq ? editingFaq.is_published !== false : true,
    });
    setFaqBusy(false);
    if (res.ok) {
      showToast(editingFaq ? 'FAQ updated live!' : 'FAQ published to website!', 'success');
      setEditingFaq(null);
      setFaqQuestion('');
      setFaqAnswer('');
    } else {
      showToast(res.error || 'Could not save FAQ.', 'error');
    }
  };

  const startEditFaq = (row) => {
    setEditingFaq(row);
    setFaqCategory(row.category || 'booking');
    setFaqQuestion(row.question || '');
    setFaqAnswer(row.answer || '');
  };

  const reorderFaqArray = async (fromIdx, toIdx) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || toIdx >= faqs.length) return;
    const next = [...faqs];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    const res = await reorderFaqs(next);
    if (!res.ok) showToast(res.error || 'Could not reorder FAQs', 'error');
  };

  return (
    <div className="flex flex-col gap-8">
      {/* 1. Home Hero & Stats Editor */}
      <section className="bg-surface border border-outline rounded-lg p-5 md:p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline pb-3">
          <div>
            <h2 className="font-headline text-headline-md text-on-surface">Home Hero, Turnaround Stats &amp; Guarantee</h2>
            <p className="font-body text-body-sm text-on-surface-muted">Synced immediately to the public home page hero &amp; dark plum guarantee band.</p>
          </div>
          <button
            type="button"
            disabled={savingSection === 'hero'}
            onClick={async () => {
              await handleSaveBlock('hero', heroForm, 'Home Hero');
              await handleSaveBlock('guarantee', guaranteeForm, 'Guarantee Band');
            }}
            className="min-h-[44px] px-5 rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary disabled:opacity-60"
          >
            {savingSection ? 'Publishing...' : 'Publish Hero & Guarantee'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Eyebrow</span>
            <input type="text" value={heroForm.eyebrow || ''} onChange={(e) => setHeroForm({ ...heroForm, eyebrow: e.target.value })} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Status Pill Badge</span>
            <input type="text" value={heroForm.badge || ''} onChange={(e) => setHeroForm({ ...heroForm, badge: e.target.value })} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
          </label>
          <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Headline Start</span>
              <input type="text" value={heroForm.headline || ''} onChange={(e) => setHeroForm({ ...heroForm, headline: e.target.value })} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Italic Accent Word</span>
              <input type="text" value={heroForm.headlineAccent || ''} onChange={(e) => setHeroForm({ ...heroForm, headlineAccent: e.target.value })} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Headline End</span>
              <input type="text" value={heroForm.headlineSuffix || ''} onChange={(e) => setHeroForm({ ...heroForm, headlineSuffix: e.target.value })} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
            </label>
          </div>
          <label className="sm:col-span-2 flex flex-col gap-1">
            <span className="font-label text-label-sm">Hero Subheadline</span>
            <textarea rows={2} value={heroForm.subheadline || ''} onChange={(e) => setHeroForm({ ...heroForm, subheadline: e.target.value })} className="p-3 rounded border border-outline-strong bg-surface" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Guarantee Heading</span>
            <input type="text" value={guaranteeForm.heading || ''} onChange={(e) => setGuaranteeForm({ ...guaranteeForm, heading: e.target.value })} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[1, 2, 3].map((n) => (
              <label key={n} className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Stat {n}</span>
                <input
                  type="text"
                  value={heroForm[`stat${n}Value`] || ''}
                  onChange={(e) => setHeroForm({ ...heroForm, [`stat${n}Value`]: e.target.value })}
                  className="min-h-[44px] px-2.5 rounded border border-outline-strong bg-surface font-mono"
                />
                <input
                  type="text"
                  value={heroForm[`stat${n}Label`] || ''}
                  onChange={(e) => setHeroForm({ ...heroForm, [`stat${n}Label`]: e.target.value })}
                  className="min-h-[36px] px-2 rounded border border-outline bg-surface text-[12px]"
                />
              </label>
            ))}
          </div>
        </div>
      </section>

      {/* 2. About Story & Services Intro */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-surface border border-outline rounded-lg p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 border-b border-outline pb-2.5">
            <h2 className="font-headline text-headline-md text-on-surface">About &amp; Founder Story</h2>
            <button
              type="button"
              disabled={savingSection === 'about'}
              onClick={() => handleSaveBlock('about', aboutForm, 'About Story')}
              className="min-h-[40px] px-4 rounded bg-primary text-on-primary font-label text-label-sm hover:bg-secondary disabled:opacity-60"
            >
              {savingSection === 'about' ? 'Saving...' : 'Save About'}
            </button>
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Heading</span>
            <input type="text" value={aboutForm.heading || ''} onChange={(e) => setAboutForm({ ...aboutForm, heading: e.target.value })} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Founder Bio</span>
            <textarea rows={3} value={aboutForm.bio || ''} onChange={(e) => setAboutForm({ ...aboutForm, bio: e.target.value })} className="p-3 rounded border border-outline-strong bg-surface" />
          </label>
          <div className="flex flex-col gap-2">
            <span className="font-label text-label-sm">3 Craft Highlight Cards</span>
            {(aboutForm.pillars || []).map((p, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-3 gap-2 border border-outline rounded p-2.5">
                <input
                  type="text"
                  value={p.title || ''}
                  onChange={(e) => {
                    const next = [...aboutForm.pillars];
                    next[idx] = { ...p, title: e.target.value };
                    setAboutForm({ ...aboutForm, pillars: next });
                  }}
                  className="min-h-[38px] px-2.5 rounded border border-outline-strong bg-surface font-label text-label-sm"
                  placeholder="Title"
                />
                <input
                  type="text"
                  value={p.desc || ''}
                  onChange={(e) => {
                    const next = [...aboutForm.pillars];
                    next[idx] = { ...p, desc: e.target.value };
                    setAboutForm({ ...aboutForm, pillars: next });
                  }}
                  className="sm:col-span-2 min-h-[38px] px-2.5 rounded border border-outline-strong bg-surface text-body-sm"
                  placeholder="Description"
                />
              </div>
            ))}
          </div>
        </section>

        <section className="bg-surface border border-outline rounded-lg p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 border-b border-outline pb-2.5">
            <h2 className="font-headline text-headline-md text-on-surface">Services Catalog &amp; Leads</h2>
            <button
              type="button"
              disabled={savingSection === 'services'}
              onClick={() => handleSaveBlock('services', servicesForm, 'Services Copy')}
              className="min-h-[40px] px-4 rounded bg-primary text-on-primary font-label text-label-sm hover:bg-secondary disabled:opacity-60"
            >
              {savingSection === 'services' ? 'Saving...' : 'Save Services'}
            </button>
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Services Page Heading</span>
            <input type="text" value={servicesForm.heading || ''} onChange={(e) => setServicesForm({ ...servicesForm, heading: e.target.value })} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Pre-Pleating Summary</span>
            <textarea rows={2} value={servicesForm.prePleatingSummary || ''} onChange={(e) => setServicesForm({ ...servicesForm, prePleatingSummary: e.target.value })} className="p-2.5 rounded border border-outline-strong bg-surface text-body-sm" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Bridal Draping Summary</span>
            <textarea rows={2} value={servicesForm.bridalSummary || ''} onChange={(e) => setServicesForm({ ...servicesForm, bridalSummary: e.target.value })} className="p-2.5 rounded border border-outline-strong bg-surface text-body-sm" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Event / Guest Summary</span>
            <textarea rows={2} value={servicesForm.eventSummary || ''} onChange={(e) => setServicesForm({ ...servicesForm, eventSummary: e.target.value })} className="p-2.5 rounded border border-outline-strong bg-surface text-body-sm" />
          </label>
        </section>
      </div>

      {/* 3. Live FAQ Knowledge Base CRUD + Drag-and-Drop / Keyboard Reorder */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleFaqSubmit} className="lg:col-span-5 bg-surface border border-outline rounded-lg p-5 flex flex-col gap-4 h-fit">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-headline-md text-on-surface">
              {editingFaq ? 'Edit FAQ Entry' : 'Add Live FAQ'}
            </h2>
            {editingFaq && (
              <button
                type="button"
                onClick={() => {
                  setEditingFaq(null);
                  setFaqQuestion('');
                  setFaqAnswer('');
                }}
                className="font-label text-label-sm text-primary hover:underline"
              >
                Cancel Edit
              </button>
            )}
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Topic Category</span>
            <select value={faqCategory} onChange={(e) => setFaqCategory(e.target.value)} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface">
              {FAQ_CATEGORIES.map(([val, lbl]) => (
                <option key={val} value={val}>{lbl}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Question *</span>
            <input
              type="text"
              required
              value={faqQuestion}
              onChange={(e) => setFaqQuestion(e.target.value)}
              placeholder="e.g., How far in advance should I submit sarees?"
              className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Answer *</span>
            <textarea
              rows={4}
              required
              value={faqAnswer}
              onChange={(e) => setFaqAnswer(e.target.value)}
              placeholder="Write a clear boutique policy answer..."
              className="p-3 rounded border border-outline-strong bg-surface"
            />
          </label>
          <button
            type="submit"
            disabled={faqBusy}
            className="min-h-[44px] px-5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary disabled:opacity-60"
          >
            {faqBusy ? 'Saving FAQ...' : editingFaq ? 'Update FAQ' : 'Publish FAQ'}
          </button>
        </form>

        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-headline text-headline-md text-on-surface">FAQ Knowledge Base ({faqs.length})</h3>
            <span className="font-body text-[12px] text-on-surface-muted">Drag rows or press ↑ / ↓ on handles to reorder</span>
          </div>
          {faqs.map((row, idx) => (
            <div
              key={row.id}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIdx !== null) reorderFaqArray(dragIdx, idx);
                setDragIdx(null);
              }}
              className={`bg-surface border rounded-lg p-4 flex items-start gap-3 transition-colors ${
                dragIdx === idx ? 'border-primary bg-silk-warm/40' : 'border-outline'
              }`}
            >
              <button
                type="button"
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp' && idx > 0) {
                    e.preventDefault();
                    reorderFaqArray(idx, idx - 1);
                  } else if (e.key === 'ArrowDown' && idx < faqs.length - 1) {
                    e.preventDefault();
                    reorderFaqArray(idx, idx + 1);
                  }
                }}
                aria-label={`Reorder FAQ ${idx + 1}: use Arrow Up or Arrow Down`}
                title="Drag or press Arrow Up / Arrow Down to reorder"
                className="p-1.5 rounded border border-outline text-on-surface-muted hover:text-primary cursor-grab shrink-0 mt-0.5"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">drag_indicator</span>
              </button>
              <div className="flex-1 min-w-0">
                <span className="px-2 py-0.5 rounded bg-gold-container text-on-gold-container font-label text-[10px] uppercase">
                  {row.category}
                </span>
                <p className="font-title text-title-md text-on-surface mt-1">{row.question}</p>
                <p className="font-body text-body-sm text-on-surface-muted mt-1">{row.answer}</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => startEditFaq(row)}
                  className="px-3 py-1.5 rounded border border-outline-strong text-label-sm font-label text-primary"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await saveFaq({ ...row, is_published: row.is_published === false });
                    if (res.ok) showToast(row.is_published === false ? 'FAQ published' : 'FAQ hidden', 'success');
                  }}
                  className="px-3 py-1.5 rounded border border-outline text-label-sm font-label"
                >
                  {row.is_published === false ? 'Hidden' : 'Published'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await deleteFaq(row);
                    if (res.ok) showToast('FAQ deleted', 'success');
                  }}
                  className="px-3 py-1.5 rounded border border-error/40 text-error text-label-sm font-label"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
