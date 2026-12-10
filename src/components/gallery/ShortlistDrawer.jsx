import React from 'react';
import { useNavigate } from 'react-router-dom';
import ModalDialog from '../common/ModalDialog';
import BoutiqueImage from '../common/BoutiqueImage';
import { useShortlist } from '../../context/ShortlistContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useBooking } from '../../context/BookingContext';
import { useToast } from '../../context/ToastContext';
import { inferDrapeStyle } from '../../hooks/usePortfolioLookbook';

export default function ShortlistDrawer({
  open,
  onClose,
  looks,
  onInspectLook,
}) {
  const navigate = useNavigate();
  const { savedKeys, removeSaved, clearShortlist } = useShortlist();
  const { settings } = useSiteConfig();
  const { savePrePleatingDraft, saveDrapingDraft } = useBooking();
  const { showToast } = useToast();

  const savedItems = savedKeys
    .map((key) => looks.find((l) => l.lookKey === key))
    .filter(Boolean);

  const shareUrl =
    typeof window !== 'undefined' && savedItems.length
      ? `${window.location.origin}/gallery?shortlist=${encodeURIComponent(savedItems.map((it) => it.lookKey).join(','))}`
      : '';

  const waNum = String(settings.studio_whatsapp || '918946092718').replace(/\D/g, '') || '918946092718';
  const waMessage = savedItems.length
    ? `Hello Mrs. Poonguzhali, here is my Bridal Saree Shortlist from Lakshy Saree Draping:\n${savedItems
        .map((it, i) => `${i + 1}. Look #${it.displayNumber} — ${it.title} (${it.fabric} · ${it.serviceBadge})`)
        .join('\n')}${shareUrl ? `\nView Shortlist: ${shareUrl}` : ''}\nI would like to discuss slots & styling for these sarees.`
    : '';
  const waHref = `https://wa.me/${waNum}?text=${encodeURIComponent(waMessage)}`;

  const handleCopyShareLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Shareable shortlist link copied! Send it to your family or makeup artist.');
    } catch {
      showToast('Unable to copy automatically — please copy from the address bar.', 'info');
    }
  };

  const handleBookShortlist = (mode) => {
    if (savedItems.length === 0) return;
    const summaryList = savedItems.map((it) => `#${it.displayNumber} ${it.title}`).join(', ');
    if (mode === 'pre-pleating') {
      savePrePleatingDraft({
        service: 'Saree Pre-Pleating',
        serviceMode: 'pre-pleating',
        qty: savedItems.length,
        foldStyle: 'Travel Box-Fold',
        fabrics: savedItems.slice(0, 4).map((it) => ({
          fabric: it.fabric,
          handling: it.title,
        })),
        notes: `Shortlisted Styles (${savedItems.length}): ${summaryList}`,
      });
      onClose();
      navigate('/booking/pre-pleating/step-1');
      return;
    }

    saveDrapingDraft({
      service: 'Bridal & Event Draping',
      serviceMode: 'draping',
      drapeStyle: inferDrapeStyle(savedItems[0]),
      peopleCount: String(Math.max(1, savedItems.length)),
      notes: `Shortlisted Bridal Styles (${savedItems.length}): ${summaryList}`,
    });
    onClose();
    navigate('/booking/draping/step-1');
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      titleId="shortlist-drawer-title"
      maxWidthClass="max-w-3xl"
    >
      <div className="flex items-start justify-between gap-3 border-b border-outline pb-3">
        <div>
          <span className="font-label text-[11px] uppercase tracking-[0.18em] text-antique-gold-text block">
            Bridal Lookbook Wishlist
          </span>
          <h2 id="shortlist-drawer-title" className="font-headline text-headline-md text-on-surface tabular-nums">
            Your Saved Looks ({savedItems.length})
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {savedItems.length > 0 && (
            <button
              type="button"
              onClick={clearShortlist}
              className="min-h-[44px] px-3 rounded border border-outline-strong text-label-sm font-label text-on-surface-muted hover:text-error"
            >
              Clear All
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Saved Looks"
            className="min-w-[44px] min-h-[44px] rounded border border-outline-strong flex items-center justify-center text-on-surface-muted hover:text-primary"
          >
            <span className="material-symbols-outlined" aria-hidden="true">close</span>
          </button>
        </div>
      </div>

      {savedItems.length === 0 ? (
        <div className="py-10 text-center flex flex-col items-center gap-3">
          <span className="material-symbols-outlined text-antique-gold-text text-display-md" aria-hidden="true">
            bookmark_add
          </span>
          <p className="font-headline text-headline-md text-on-surface">No Saved Looks Yet</p>
          <p className="font-body text-body-sm text-on-surface-muted max-w-md">
            Tap the bookmark icon on any saree card to compare your favorite Muhurtham &amp; pre-pleating styles side-by-side or share them on WhatsApp.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-h-[50dvh] overflow-y-auto pr-1">
            {savedItems.map((it) => (
              <div
                key={it.lookKey}
                className="bg-surface-container-low border border-outline rounded-lg p-3 flex items-center gap-3"
              >
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onInspectLook(it);
                  }}
                  className="w-16 h-[86px] rounded overflow-hidden border border-outline shrink-0 bg-surface-container"
                >
                  <BoutiqueImage
                    src={it.image}
                    alt={it.title}
                    className="w-full h-full object-cover object-top"
                  />
                </button>
                <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                  <span className="font-label text-[10px] uppercase tracking-wider text-antique-gold-text">
                    {it.serviceBadge} · #{it.displayNumber}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onInspectLook(it);
                    }}
                    className="font-headline text-title-md text-on-surface text-left truncate hover:text-primary"
                  >
                    {it.title}
                  </button>
                  <span className="font-body text-[12px] text-on-surface-muted truncate">{it.fabric}</span>
                  <span className="font-mono text-[12px] text-primary font-semibold tabular-nums mt-0.5">
                    From ₹{it.startingPrice.toLocaleString('en-IN')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => removeSaved(it.lookKey)}
                  aria-label={`Remove ${it.title} from shortlist`}
                  className="min-w-[44px] min-h-[44px] rounded flex items-center justify-center text-on-surface-muted hover:text-error shrink-0"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
                </button>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-outline flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleBookShortlist('pre-pleating')}
                className="min-h-[44px] px-4 rounded bg-primary text-on-primary font-label text-label-md hover:bg-secondary inline-flex items-center justify-center gap-1.5"
              >
                <span>Book Pre-Pleating ({savedItems.length})</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
              </button>
              <button
                type="button"
                onClick={() => handleBookShortlist('draping')}
                className="min-h-[44px] px-4 rounded border border-antique-gold bg-silk-warm text-primary font-label text-label-md hover:bg-gold-container/50 inline-flex items-center justify-center gap-1.5"
              >
                <span>Book Bridal / Event Draping</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="min-h-[44px] px-4 rounded border border-antique-gold bg-surface text-primary font-label text-label-md inline-flex items-center justify-center gap-2 hover:bg-silk-warm"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">content_copy</span>
                <span>Copy Shareable Link</span>
              </button>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 rounded bg-success text-on-success font-label text-label-md inline-flex items-center justify-center gap-2 hover:opacity-90"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chat</span>
                <span>Share Shortlist on WhatsApp</span>
              </a>
            </div>
          </div>
        </>
      )}
    </ModalDialog>
  );
}
