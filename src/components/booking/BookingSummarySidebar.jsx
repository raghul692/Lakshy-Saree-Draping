import React from 'react';
import { useBooking } from '../../context/BookingContext';

export default function BookingSummarySidebar({ mode = 'pre-pleating', liveOverrides = {} }) {
  const { ppDraft, drDraft } = useBooking();
  const data = mode === 'pre-pleating' ? { ...ppDraft, ...liveOverrides } : { ...drDraft, ...liveOverrides };

  return (
    <aside className="lg:col-span-4 flex flex-col gap-5 lg:sticky lg:top-24 h-fit">
      <div className="bg-surface border border-antique-gold/50 rounded-lg p-6 flex flex-col gap-4">
        <div className="border-b border-outline pb-3">
          <span className="font-label text-label-sm uppercase tracking-[0.18em] text-antique-gold-text block">
            Atelier Concierge
          </span>
          <h2 className="font-headline text-headline-md text-on-surface mt-0.5">
            {mode === 'pre-pleating' ? 'Pre-Pleating Summary' : 'Draping Summary'}
          </h2>
        </div>

        <dl className="flex flex-col gap-3 text-body-sm">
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
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="font-label text-label-sm uppercase text-on-surface-muted">Dates</dt>
                <dd className="font-mono text-body-sm text-on-surface tabular-nums break-words">
                  {data.dropoffDate || data.readyDate
                    ? `${data.dropoffDate || 'TBD'} → ${data.readyDate || 'TBD'}`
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
                {data.peopleCount && (
                  <dd className="font-mono text-body-sm text-on-surface-muted tabular-nums">
                    {data.peopleCount} {Number(data.peopleCount) === 1 ? 'person' : 'people'}
                  </dd>
                )}
              </div>
              <div className="min-w-0">
                <dt className="font-label text-label-sm uppercase text-on-surface-muted">Event Date &amp; Time</dt>
                <dd className="font-mono text-body-sm text-on-surface tabular-nums break-words">
                  {data.eventDate
                    ? `${data.eventDate}${data.preferredTime ? ` · ${data.preferredTime}` : ''}`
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
        </dl>

        <div className="pt-3 border-t border-outline flex items-start gap-2.5 text-body-sm text-on-surface-muted">
          <span className="material-symbols-outlined text-antique-gold-text text-body-lg shrink-0" aria-hidden="true">
            verified_user
          </span>
          <span>Pin-safe silk handling. Pricing &amp; slot confirmed directly by Mrs. Poonguzhali.</span>
        </div>
      </div>
    </aside>
  );
}
