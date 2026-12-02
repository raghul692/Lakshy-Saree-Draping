import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import BackButton from '../common/BackButton';
import { clearAdminSession } from '../auth/ProtectedRoute';
import { useBooking } from '../../context/BookingContext';

const SIDEBAR_ITEMS = [
  { to: '/admin/overview', icon: 'dashboard', label: 'Overview' },
  { to: '/admin/bookings', icon: 'list_alt', label: 'Bookings' },
  { to: '/admin/calendar-conflicts', icon: 'calendar_month', label: 'Calendar / Conflicts' },
  { to: '/admin/notifications', icon: 'notifications', label: 'Notifications' },
  { to: '/admin/reviews', icon: 'star', label: 'Reviews' },
  { to: '/admin/cms', icon: 'photo_library', label: 'CMS (Gallery & Offers)' },
  { to: '/admin/profile-settings', icon: 'manage_accounts', label: 'Profile & Settings' },
];

export default function AdminLayout({ title = 'Lakshy Saree Draping | Admin', children }) {
  const { pathname } = useLocation();
  const { bookings } = useBooking();
  const newCount = bookings.filter((b) => !b.archived && b.status === 'New').length;

  const isActive = (to) => pathname === to;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background text-on-surface">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-surface border-r border-outline min-h-screen justify-between p-5">
        <div className="flex flex-col gap-6">
          <div className="border-b border-outline pb-4 flex flex-col items-start gap-2">
            <div className="inline-flex items-center justify-center rounded-md bg-[#310A1F] px-2.5 py-1.5 border border-antique-gold/40">
              <img
                src="/assets/logo/lakshy-logo-full.png"
                alt="Lakshy Saree Draping"
                className="h-11 w-auto object-contain"
              />
            </div>
            <span className="font-label text-label-sm uppercase tracking-widest text-antique-gold-text">Admin</span>
          </div>
          <nav aria-label="Admin Sidebar" className="flex flex-col gap-1.5">
            {SIDEBAR_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={
                  isActive(item.to)
                    ? 'min-h-[44px] flex items-center gap-3 px-3.5 rounded bg-primary text-on-primary font-label text-label-lg'
                    : 'min-h-[44px] flex items-center gap-3 px-3.5 rounded text-on-surface-muted hover:bg-surface-container hover:text-primary font-label text-label-lg'
                }
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">{item.icon}</span>
                <span className="flex-1 truncate">{item.label}</span>
                {item.to === '/admin/bookings' && newCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-gold-container text-on-gold-container font-mono text-[11px] tabular-nums">
                    {newCount}
                  </span>
                )}
              </Link>
            ))}
          </nav>
        </div>
        <Link
          to="/admin/login"
          onClick={clearAdminSession}
          className="min-h-[44px] flex items-center gap-3 px-3.5 rounded border border-outline text-on-surface-muted hover:text-error font-label text-label-lg"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">logout</span>
          <span>Logout</span>
        </Link>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-40 bg-surface border-b border-outline px-4 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/assets/logo/lakshy-logo-mark.png"
            alt="Lakshy Saree Draping"
            className="w-9 h-9 rounded object-contain shrink-0 border border-antique-gold/40"
          />
          <span className="font-display text-title-md text-primary font-semibold truncate">{title}</span>
        </div>
        <Link
          to="/admin/login"
          onClick={clearAdminSession}
          aria-label="Logout"
          className="w-11 h-11 shrink-0 inline-flex items-center justify-center rounded border border-outline text-on-surface-muted"
        >
          <span className="material-symbols-outlined" aria-hidden="true">logout</span>
        </Link>
      </header>

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 flex flex-col gap-6 pb-20 lg:pb-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <BackButton
            fallbackTo={isActive('/admin/overview') ? '/' : '/admin/overview'}
            label={isActive('/admin/overview') ? 'Public Site' : 'Back'}
          />
          <Link to="/" className="font-label text-label-sm text-on-surface-muted hover:text-primary">
            View Public Website
          </Link>
        </div>
        <nav aria-label="Mobile section shortcuts" className="lg:hidden flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
          {SIDEBAR_ITEMS.map((item) => {
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-label-sm font-medium border transition-colors min-h-[36px] ${
                  active
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface-container-low text-on-surface-muted border-outline-variant/40 hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">{item.icon}</span>
                <span className="whitespace-nowrap">{item.label}</span>
                {item.to === '/admin/bookings' && newCount > 0 && (
                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums leading-none ${active ? 'bg-on-primary/20 text-on-primary' : 'bg-primary text-on-primary'}`}>
                    {newCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Admin Mobile"
        className="lg:hidden sticky bottom-0 z-40 bg-surface border-t border-outline grid grid-cols-5 h-16 pb-[env(safe-area-inset-bottom)]"
      >
        <Link
          to="/admin/overview"
          className={`flex flex-col items-center justify-center font-label text-[11px] sm:text-label-sm ${
            isActive('/admin/overview') ? 'text-primary' : 'text-on-surface-muted'
          }`}
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">dashboard</span>
          <span>Overview</span>
        </Link>
        <Link
          to="/admin/bookings"
          className={`flex flex-col items-center justify-center font-label text-[11px] sm:text-label-sm ${
            isActive('/admin/bookings') ? 'text-primary' : 'text-on-surface-muted'
          }`}
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">list_alt</span>
          <span>Bookings</span>
        </Link>
        <Link
          to="/admin/calendar-conflicts"
          className={`flex flex-col items-center justify-center font-label text-[11px] sm:text-label-sm ${
            isActive('/admin/calendar-conflicts') ? 'text-primary' : 'text-on-surface-muted'
          }`}
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">calendar_month</span>
          <span>Calendar</span>
        </Link>
        <Link
          to="/admin/notifications"
          className={`flex flex-col items-center justify-center font-label text-[11px] sm:text-label-sm ${
            isActive('/admin/notifications') ? 'text-primary' : 'text-on-surface-muted'
          }`}
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">notifications</span>
          <span>Alerts</span>
        </Link>
        <Link
          to="/admin/profile-settings"
          className={`flex flex-col items-center justify-center font-label text-[11px] sm:text-label-sm ${
            isActive('/admin/profile-settings') ? 'text-primary' : 'text-on-surface-muted'
          }`}
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">manage_accounts</span>
          <span>Profile</span>
        </Link>
      </nav>
    </div>
  );
}
