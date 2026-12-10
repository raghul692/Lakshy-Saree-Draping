import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { acquireBodyScrollLock } from '../../lib/scrollLock';

const ADMIN_PAGES = [
  { label: 'Overview Dashboard', path: '/admin/overview', icon: 'dashboard', hint: 'Stats & agenda', roles: ['owner'] },
  { label: 'All Bookings', path: '/admin/bookings', icon: 'list_alt', hint: 'Search, filter & batch', roles: ['owner'] },
  { label: 'Visitor & Revenue Analytics', path: '/admin/analytics', icon: 'track_changes', hint: 'Visitors, funnel & revenue', roles: ['owner'] },
  { label: 'Calendar & Blocks', path: '/admin/calendar-conflicts', icon: 'calendar_month', hint: 'Slots, weekly & conflicts', roles: ['owner'] },
  { label: 'Artisan Saree Queue', path: '/admin/artisan-queue', icon: 'checkroom', hint: 'Per-saree pleating tracker', roles: ['owner', 'studio_artisan'] },
  { label: 'Artist Schedule', path: '/admin/artist-schedule', icon: 'event_available', hint: 'Assigned bridal sessions', roles: ['owner', 'draping_artist'] },
  { label: 'Staff Access & RBAC', path: '/admin/staff', icon: 'badge', hint: 'Invite & revoke studio staff', roles: ['owner'] },
  { label: 'Pricing & Site Config', path: '/admin/settings', icon: 'tune', hint: 'Rates, WA templates, artists', roles: ['owner'] },
  { label: 'CMS (Gallery, Offers & Content)', path: '/admin/cms', icon: 'photo_library', hint: 'Photos, FAQs & copy', roles: ['owner'] },
  { label: 'Reviews Moderation', path: '/admin/reviews', icon: 'star', hint: 'Approve client ratings', roles: ['owner'] },
  { label: 'Notifications & Outbox', path: '/admin/notifications', icon: 'notifications', hint: 'Resend outbox & WhatsApp logs', roles: ['owner'] },
  { label: 'Archived Records', path: '/admin/archived-bookings', icon: 'inventory_2', hint: 'Restore archived items', roles: ['owner'] },
  { label: 'Audit Logs & System Health', path: '/admin/audit-logs', icon: 'history', hint: 'Health checks, JSON/CSV & trail', roles: ['owner'] },
  { label: 'Account & 2FA', path: '/admin/account', icon: 'verified_user', hint: 'Security & active sessions', roles: ['owner', 'draping_artist', 'studio_artisan'] },
];

export default function CommandPalette({ open, onClose }) {
  const navigate = useNavigate();
  const { bookings } = useBooking();
  const { role, isOwner } = useAdminAuth();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const prevFocusRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setActiveIndex(0);
      const prev = prevFocusRef.current;
      prevFocusRef.current = null;
      if (prev && typeof prev.focus === 'function') {
        setTimeout(() => prev.focus(), 0);
      }
      return undefined;
    }
    prevFocusRef.current = document.activeElement;
    const releaseScrollLock = acquireBodyScrollLock();
    const id = setTimeout(() => inputRef.current?.focus(), 20);
    return () => {
      clearTimeout(id);
      releaseScrollLock();
    };
  }, [open]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector(`[data-palette-idx="${activeIndex}"]`);
    activeEl?.scrollIntoView?.({ block: 'nearest' });
  }, [open, activeIndex]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pages = role
      ? ADMIN_PAGES.filter(
          (p) =>
            p.roles.includes(role) &&
            (!q || p.label.toLowerCase().includes(q) || p.hint.toLowerCase().includes(q))
        ).map((p) => ({
          id: `page:${p.path}`,
          group: 'Navigation',
          label: p.label,
          sub: p.hint,
          icon: p.icon,
          run: () => {
            navigate(p.path);
            onClose();
          },
        }))
      : [];

    const quickActions = isOwner
      ? [
          {
            id: 'act:new-booking',
            group: 'Quick Actions',
            label: 'New Walk-In / Phone Booking',
            sub: 'Open manual booking creator in Bookings',
            icon: 'add_circle',
            run: () => {
              navigate('/admin/bookings?new=1');
              onClose();
            },
          },
          {
            id: 'act:block-date',
            group: 'Quick Actions',
            label: 'Block Studio Date / Slot',
            sub: 'Jump to Calendar & Availability Blocker',
            icon: 'event_busy',
            run: () => {
              navigate('/admin/calendar-conflicts');
              onClose();
            },
          },
          {
            id: 'act:invite-staff',
            group: 'Quick Actions',
            label: 'Invite Staff Member (RBAC)',
            sub: 'Assign Draping Artist or Studio Artisan access',
            icon: 'person_add',
            run: () => {
              navigate('/admin/staff');
              onClose();
            },
          },
          {
            id: 'act:download-backup',
            group: 'Quick Actions',
            label: 'Export Backup / Audit Logs',
            sub: 'Open Audit Logs & System Health',
            icon: 'download',
            run: () => {
              navigate('/admin/audit-logs');
              onClose();
            },
          },
        ].filter((a) => !q || a.label.toLowerCase().includes(q) || a.sub.toLowerCase().includes(q))
      : [];

    const matchedBookings =
      q && isOwner
        ? (bookings || [])
            .filter(
              (b) =>
                b.ref?.toLowerCase().includes(q) ||
                b.name?.toLowerCase().includes(q) ||
                String(b.phone || '').includes(q)
            )
            .slice(0, 6)
            .map((b) => ({
              id: `bk:${b.ref}`,
              group: 'Bookings',
              label: `${b.ref} · ${b.name}`,
              sub: `${b.service} · ${b.date || 'Unscheduled'} · ${b.status}`,
              icon: 'receipt_long',
              run: () => {
                navigate(`/admin/booking-details?ref=${encodeURIComponent(b.ref)}`);
                onClose();
              },
            }))
        : [];

    return [...matchedBookings, ...quickActions, ...pages];
  }, [query, bookings, navigate, onClose, role, isOwner]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'Tab') {
      const container = e.currentTarget;
      const focusables = Array.from(container.querySelectorAll('input, button, [href]')).filter((el) => !el.disabled);
      if (focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (results.length > 0 ? (prev - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      results[activeIndex].run();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] p-4 bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Admin Quick Command Palette"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={handleKeyDown}
    >
      <div className="w-full max-w-xl rounded-xl bg-surface border border-antique-gold/60 shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-outline">
          <span className="material-symbols-outlined text-primary" aria-hidden="true">search</span>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isOwner
                ? 'Jump to admin page, action, or search e.g., LSD-2026-0042 / phone / client...'
                : 'Jump to your assigned studio workspace or account...'
            }
            aria-label="Command palette search"
            aria-controls="command-palette-list"
            aria-activedescendant={results[activeIndex] ? `palette-opt-${activeIndex}` : undefined}
            className="flex-1 bg-transparent font-body text-body-md text-on-surface focus:outline-none min-h-[44px]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick search"
            className="min-h-[44px] min-w-[44px] px-2 rounded border border-outline font-mono text-[11px] text-on-surface-muted hover:text-primary"
          >
            Esc
          </button>
        </div>

        <div
          id="command-palette-list"
          ref={listRef}
          role="listbox"
          aria-label="Search results"
          className="max-h-[60vh] overflow-y-auto divide-y divide-outline/50"
        >
          {results.length === 0 ? (
            <div className="p-6 text-center font-body text-body-sm text-on-surface-muted">
              No matching pages or records for &quot;{query}&quot;.
            </div>
          ) : (
            results.map((item, idx) => (
              <button
                key={item.id}
                id={`palette-opt-${idx}`}
                data-palette-idx={idx}
                role="option"
                aria-selected={idx === activeIndex}
                type="button"
                onClick={item.run}
                className={`w-full min-h-[44px] text-left px-4 py-3 flex items-center gap-3 transition-colors ${
                  idx === activeIndex ? 'bg-silk-warm text-primary' : 'hover:bg-silk-warm/50 text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[20px] shrink-0 text-primary" aria-hidden="true">
                  {item.icon}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-label text-label-md truncate">{item.label}</p>
                  <p className="font-body text-[12px] text-on-surface-muted truncate">{item.sub}</p>
                </div>
                <span className="px-2 py-0.5 rounded bg-surface-container font-label text-[10px] uppercase text-on-surface-muted shrink-0">
                  {item.group}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
