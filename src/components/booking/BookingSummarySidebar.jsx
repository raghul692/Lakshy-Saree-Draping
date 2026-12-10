import React, { useState } from 'react';
import { useBooking } from '../../context/BookingContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { formatDisplayDateIST, formatDisplayTime } from '../../lib/validation';

export default function BookingSummarySidebar({
  mode = 'pre-pleating',
  liveOverrides = {},
  collapsibleMobile = false,
}) {
  const { ppDraft, drDraft } = useBooking();
  const { settings } = useSiteConfig();
  const [mobileOpen, setMobileOpen] = useState(!collapsibleMobile);
  const data = mode === 'pre-pleating' ? { ...ppDraft, ...liveOverrides } : { ...drDraft, ...liveOverrides };

  const preRate = Number(settings?.pre_pleating_rate ?? settings?.pre_pleating_base_rate ?? 350);
  const expressAddOn = Number(settings?.express_pre_pleating_fee ?? 150);
  const drapeRate = Number(settings?.bridal_draping_rate ?? settings?.bridal_draping_base_rate ?? 3500);
  const guestRate = Number(settings?.additional_drape_rate ?? 1200);

  const isExpress = String(data.turnaround || '').toLowerCase().includes('express');
  const sareeQty = Math.max(1, Number(data.qty || 1));
  const guestQty = Math.max(1, Number(data.peopleCount || 1));
  const estimateText =
    mode === 'pre-pleating'
      ? `Approx. ₹${(sareeQty * (preRate + (isExpress ? expressAddOn : 0))).toLocaleString('en-IN')}+`
      : `From ₹${(drapeRate + Math.max(0, guestQty - 1) * guestRate).toLocaleString('en-IN')}+`;

  const compactLabel =
    mode === 'pre-pleating'
      ? `${data.qty ? `${data.qty} Saree${Number(data.qty) === 1 ? '' : 's'}` : 'Sarees pending'}${data.dropoffDate ? ` · ${formatDisplayDateIST(data.dropoffDate)}` : ''}`
      : `${data.eventType || 'Wedding'}${data.eventDate ? ` · ${formatDisplayDateIST(data.eventDate)}` : ''}`;

  return (
    <aside
      aria-label={mode === 'pre-pleating' ? 'Pre-Pleating Booking Summary' : 'Bridal Draping Booking Summary'}
      className="lg:col-span-4 flex flex-col gap-5 lg:sticky lg:top-24 h-fit"
    >
      <div className="bg-surface border border-antique-gold/50 rounded-lg p-5 sm:p-6 flex flex-col gap-4">
        <div className="border-b border-outline pb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="font-label text-label-sm uppercase tracking-[0.18em] text-antique-gold-text block">
              Atelier Concierge
            </span>
            <h2 className="font-headline text-headline-md text-on-surface mt-0.5">
              {mode === 'pre-pleating' ? 'Pre-Pleating Summary' : 'Draping Summary'}
            </h2>
            {!mobileOpen && collapsibleMobile && (
              <p className="lg:hidden font-body text-body-sm text-on-surface-muted mt-1 truncate">
                {compactLabel} · <span className="font-mono text-primary">{estimateText}</span>
              </p>
            )}
          </div>
          {collapsibleMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              className="lg:hidden min-h-[44px] px-3 rounded border border-outline bg-surface-container-low font-label text-label-sm uppercase text-primary inline-flex items-center gap-1 shrink-0"
            >
              <span>{mobileOpen ? 'Hide' : 'Details'}</span>
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                {mobileOpen ? 'expand_less' : 'expand_more'}
              </span>
            </button>
          )}
        </div>

        <dl className={`flex-col gap-3 text-body-sm ${mobileOpen ? 'flex' : 'hidden lg:flex'}`}>
          <div className="min-w-0">
            <dt className="font-label text-label-sm uppercase text-on-surface-muted">Customer</dt>
            <dd className="font-body text-body-md text-on-surface font-medium break-words">
              {data.name || 'Not entered yet'}
            </dd>
            {data.phone && (
              <dd className="font-mono text-body-sm text-on-surface-muted tabular-nums break-words">
                {data.cc || '+91'} {data.phone} · {data.contactMethod || 'WhatsApp'}
              </dd>
            )}
          </div>

          {mode === 'pre-pleating' ? (
            <>
              <div className="min-w-0">
                <dt className="font-label text-label-sm uppercase text-on-surface-muted">Sarees &amp; Finish</dt>
                <dd className="font-body text-body-md text-on-surface tabular-nums break-words">
                  {data.qty ? `${data.qty} ${Number(data.qty) === 1 ? 'Saree' : 'Sarees'}` : 'Pending selection'}
                  {data.foldStyle ? ` · ${data.foldStyle}` : ''}
                  {data.turnaround ? ` · ${data.turnaround}` : ''}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="font-label text-label-sm uppercase text-on-surface-muted">Dates</dt>
                <dd className="font-mono text-body-sm text-on-surface tabular-nums break-words">
                  {data.dropoffDate || data.readyDate
                    ? `${data.dropoffDate ? formatDisplayDateIST(data.dropoffDate) : 'TBD'} to ${data.readyDate ? formatDisplayDateIST(data.readyDate) : 'TBD'}`
                    : 'Drop-off & ready dates pending'}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="font-label text-label-sm uppercase text-on-surface-muted">Handover</dt>
                <dd className="font-body text-body-sm text-on-surface-muted break-words">
                  {data.handoverMethod || 'Studio drop-off or Porter'}
                </dd>
              </div>
            </>
          ) : (
            <>
              <div className="min-w-0">
                <dt className="font-label text-label-sm uppercase text-on-surface-muted">Occasion &amp; Style</dt>
                <dd className="font-body text-body-md text-on-surface break-words">
                  {data.eventType || 'Wedding'}
                  {data.drapeStyle ? ` · ${data.drapeStyle}` : ''}
                </dd>
                {(data.peopleCount || data.sareesCount) && (
                  <dd className="font-mono text-body-sm text-on-surface-muted tabular-nums">
                    {data.peopleCount ? `${data.peopleCount} ${Number(data.peopleCount) === 1 ? 'person' : 'people'}` : ''}
                    {data.peopleCount && data.sareesCount ? ' · ' : ''}
                    {data.sareesCount ? `${data.sareesCount} ${Number(data.sareesCount) === 1 ? 'saree' : 'sarees'}` : ''}
                  </dd>
                )}
              </div>
              <div className="min-w-0">
                <dt className="font-label text-label-sm uppercase text-on-surface-muted">Event Date &amp; Time</dt>
                <dd className="font-mono text-body-sm text-on-surface tabular-nums break-words">
                  {data.eventDate
                    ? `${formatDisplayDateIST(data.eventDate)}${data.preferredTime ? ` · ${formatDisplayTime(data.preferredTime)}` : ''}`
                    : 'Schedule pending'}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="font-label text-label-sm uppercase text-on-surface-muted">Venue</dt>
                <dd className="font-body text-body-sm text-on-surface-muted break-words">
                  {[data.venueName, data.venueArea].filter(Boolean).join(', ') || 'Venue details pending'}
                </dd>
              </div>
            </>
          )}

          <div className="pt-2 border-t border-outline/60 min-w-0">
            <dt className="font-label text-label-sm uppercase text-on-surface-muted flex items-baseline justify-between gap-2">
              <span>Estimated Fee</span>
              <span className="font-mono text-body-md font-semibold text-primary tabular-nums">{estimateText}</span>
            </dt>
            <dd className="font-label text-[11px] text-on-surface-muted mt-0.5">₹0 charged online</dd>
          </div>
        </dl>

        <div className="pt-3 border-t border-outline flex items-start gap-2.5 text-body-sm text-on-surface-muted">
          <span className="material-symbols-outlined text-antique-gold-text text-body-lg shrink-0" aria-hidden="true">
            verified_user
          </span>
          <span>Pin-safe silk handling. Final quote and slot confirmed directly by Mrs. Poonguzhali.</span>
        </div>
      </div>
    </aside>
  );
}
