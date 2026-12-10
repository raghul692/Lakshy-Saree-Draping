import React, { useState, useEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Breadcrumb from '../common/Breadcrumb';
import CommandPalette from '../admin/CommandPalette';
import NetworkStatusBanner from '../common/NetworkStatusBanner';
import ShortcutsModal from '../admin/ShortcutsModal';
import { useBooking } from '../../context/BookingContext';
import { useAdminAuth } from '../../context/AdminAuthContext';

const SIDEBAR_ITEMS = [
  { to: '/admin/overview', icon: 'dashboard', label: 'Overview', short: 'Home', roles: ['owner'] },
  { to: '/admin/bookings', icon: 'list_alt', label: 'Bookings', short: 'Bookings', roles: ['owner'] },
  { to: '/admin/analytics', icon: 'track_changes', label: 'Visitor & Revenue Analytics', short: 'Analytics', roles: ['owner'] },
  { to: '/admin/calendar-conflicts', icon: 'calendar_month', label: 'Calendar & Blocks', short: 'Calendar', roles: ['owner'] },
  { to: '/admin/artisan-queue', icon: 'checkroom', label: 'Artisan Saree Queue', short: 'Sarees', roles: ['owner', 'studio_artisan'] },
  { to: '/admin/artist-schedule', icon: 'event_available', label: 'Artist Schedule', short: 'Schedule', roles: ['owner', 'draping_artist'] },
  { to: '/admin/cms', icon: 'photo_library', label: 'CMS (Gallery & Offers)', short: 'CMS', roles: ['owner'] },
  { to: '/admin/reviews', icon: 'star', label: 'Reviews', short: 'Reviews', roles: ['owner'] },
  { to: '/admin/notifications', icon: 'notifications', label: 'Notifications', short: 'Alerts', roles: ['owner'] },
  { to: '/admin/staff', icon: 'badge', label: 'Staff Access (RBAC)', short: 'Staff', roles: ['owner'] },
  { to: '/admin/settings', icon: 'tune', label: 'Pricing & Site Config', short: 'Config', roles: ['owner'] },
  { to: '/admin/audit-logs', icon: 'history', label: 'Audit & System Health', short: 'Audit', roles: ['owner'] },
  { to: '/admin/account', icon: 'verified_user', label: 'Account & 2FA', short: 'Account', roles: ['owner', 'draping_artist', 'studio_artisan'] },
];

const ROLE_LABELS = {
  owner: 'Owner · Full Control',
  draping_artist: 'Draping Artist',
  studio_artisan: 'Studio Artisan',
};

export default function AdminLayout({ title = 'Lakshy Saree Draping | Admin', children }) {
  const location = useLocation();
  const { pathname } = location;
  const navigate = useNavigate();
  const { bookings } = useBooking();
  const { idleSecondsLeft, stayActive, logoutCurrent, role, staffProfile, isOwner, roleHomeRoute } = useAdminAuth();
  const [cmdOpen, setCmdOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [deniedBannerDismissed, setDeniedBannerDismissed] = useState(false);
  const showDeniedBanner = Boolean(location.state?.accessDenied) && !deniedBannerDismissed;

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
        return;
      }
      const tag = String(e.target?.tagName || '').toLowerCase();
      const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable;
      if (!isTyping && e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const visibleItems = useMemo(() => {
    if (!role) return [];
    return SIDEBAR_ITEMS.filter((item) => item.roles.includes(role));
  }, [role]);

  const mobileBottomItems = useMemo(() => {
    if (role === 'draping_artist') {
      return [
        ['/admin/artist-schedule', 'event_available', 'Schedule'],
        ['/admin/account', 'verified_user', 'Account'],
      ];
    }
    if (role === 'studio_artisan') {
      return [
        ['/admin/artisan-queue', 'checkroom', 'Sarees'],
        ['/admin/account', 'verified_user', 'Account'],
      ];
    }
    if (role === 'owner') {
      return [
        ['/admin/overview', 'dashboard', 'Overview'],
        ['/admin/bookings', 'list_alt', 'Bookings'],
        ['/admin/calendar-conflicts', 'calendar_month', 'Calendar'],
        ['/admin/settings', 'tune', 'Config'],
        ['/admin/account', 'verified_user', 'Account'],
      ];
    }
    return [];
  }, [role]);

  const newCount = isOwner ? bookings.filter((b) => !b.archived && b.status === 'New').length : 0;

  const isActive = (to) => {
    if (to === '/admin/account') {
      return pathname === '/admin/account' || pathname === '/admin/profile-settings';
    }
    return pathname === to;
  };

  const handleLogout = async () => {
    await logoutCurrent({ expired: false });
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background text-on-surface overflow-x-clip">
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>
      <NetworkStatusBanner mode="admin" />
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col w-64 shrink-0 bg-surface border-r border-outline min-h-screen justify-between p-5">
        <div className="flex flex-col gap-5">
          <div className="border-b border-outline pb-4 flex flex-col items-start gap-2">
            <img
              src="/assets/logo/lakshy-logo-transparent.webp"
              alt="Lakshy Saree Draping"
              className="h-11 w-auto object-contain"
            />
            <span className="font-label text-label-sm uppercase tracking-widest text-antique-gold-text">
              Studio Control Center
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-full bg-gold-container/60 border border-antique-gold/50 font-label text-[11px] text-primary">
                {ROLE_LABELS[role] || 'Studio Staff'}
              </span>
              {staffProfile?.displayName && (
                <span className="font-body text-[12px] text-on-surface-muted truncate max-w-[140px]">
                  {staffProfile.displayName}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className="min-h-[40px] w-full flex items-center justify-between gap-2 px-3 rounded border border-outline-strong bg-surface-container-low text-on-surface-muted hover:border-antique-gold hover:text-primary font-label text-[12px]"
          >
            <span className="inline-flex items-center gap-2">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">search</span>
              <span>Quick Search</span>
            </span>
            <kbd className="px-1.5 py-0.5 rounded border border-outline font-mono text-[10px]">Ctrl K</kbd>
          </button>

          <nav aria-label="Admin Sidebar" className="flex flex-col gap-1">
            {visibleItems.map((item) => {
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={
                    active
                      ? 'min-h-[44px] flex items-center gap-3 px-3.5 rounded bg-primary text-on-primary font-label text-label-md'
                      : 'min-h-[44px] flex items-center gap-3 px-3.5 rounded text-on-surface-muted hover:bg-surface-container hover:text-primary font-label text-label-md'
                  }
                >
                  <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.to === '/admin/bookings' && newCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-gold-container text-on-gold-container font-mono text-[11px] tabular-nums">
                      {newCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="min-h-[44px] w-full flex items-center gap-3 px-3.5 rounded border border-outline text-on-surface-muted hover:text-error hover:border-error/40 font-label text-label-lg"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">logout</span>
          <span>Logout</span>
        </button>
      </aside>

      {/* Mobile Header */}
      <header className="no-print lg:hidden sticky top-0 z-40 bg-surface border-b border-outline px-4 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/assets/logo/lakshy-logo-mark.webp"
            alt="Lakshy Saree Draping"
            className="w-9 h-9 rounded object-contain shrink-0 border border-antique-gold/40"
          />
          <div className="min-w-0">
            <span className="font-display text-title-md text-primary font-semibold truncate block">{title}</span>
            <span className="font-label text-[10px] uppercase tracking-wider text-antique-gold-text block">
              {ROLE_LABELS[role] || 'Studio'}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            aria-label="Quick search (Ctrl+K)"
            className="w-11 h-11 shrink-0 inline-flex items-center justify-center rounded border border-outline text-on-surface-muted hover:text-primary"
          >
            <span className="material-symbols-outlined" aria-hidden="true">search</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Logout"
            className="w-11 h-11 shrink-0 inline-flex items-center justify-center rounded border border-outline text-on-surface-muted hover:text-error"
          >
            <span className="material-symbols-outlined" aria-hidden="true">logout</span>
          </button>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 flex flex-col gap-6 pb-24 lg:pb-8 focus:outline-none">
        {showDeniedBanner && (
          <div
            role="alert"
            className="bg-warning-container border border-warning rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2 text-body-sm text-on-warning-container">
              <span className="material-symbols-outlined shrink-0" aria-hidden="true">lock</span>
              <span>That section requires studio owner permissions. You were returned to your workspace.</span>
            </div>
            <button
              type="button"
              onClick={() => setDeniedBannerDismissed(true)}
              className="min-h-[44px] px-3 rounded border border-outline bg-surface font-label text-label-sm text-primary"
            >
              Dismiss
            </button>
          </div>
        )}

        {idleSecondsLeft !== null && (
          <div
            role="alert"
            className="bg-warning-container border border-warning rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2 text-body-sm text-on-warning-container">
              <span className="material-symbols-outlined shrink-0" aria-hidden="true">timer</span>
              <span>
                Inactivity lock in <strong className="font-mono tabular-nums">{idleSecondsLeft}s</strong> for your security.
              </span>
            </div>
            <button
              type="button"
              onClick={stayActive}
              className="min-h-[44px] px-3.5 rounded bg-primary text-on-primary font-label text-label-sm"
            >
              Stay Signed In
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline/60 pb-2.5">
          <Breadcrumb
            items={
              isActive(roleHomeRoute)
                ? [{ label: 'Control Center' }, { label: title }]
                : [{ label: 'Control Center', to: roleHomeRoute }, { label: title }]
            }
          />
          <Link to="/" className="min-h-[44px] -my-2 font-label text-label-sm text-on-surface-muted hover:text-primary inline-flex items-center gap-1">
            <span>Public Website</span>
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">open_in_new</span>
          </Link>
        </div>

        {/* Mobile Quick-Access Section Pills (only when extra views exist beyond bottom bar) */}
        {visibleItems.length > 2 && (
          <nav
            aria-label="Mobile section shortcuts"
            className="lg:hidden flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1"
          >
            {visibleItems.map((item) => {
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-label-sm font-medium border transition-colors min-h-[44px] ${
                    active
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface-container-low text-on-surface-muted border-outline hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span className="whitespace-nowrap">{item.short}</span>
                  {item.to === '/admin/bookings' && newCount > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums leading-none ${
                        active ? 'bg-on-primary/20 text-on-primary' : 'bg-primary text-on-primary'
                      }`}
                    >
                      {newCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        )}

        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Admin Mobile"
        className={`no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface border-t border-outline grid ${
          mobileBottomItems.length === 2 ? 'grid-cols-2' : 'grid-cols-5'
        } h-16 pb-[env(safe-area-inset-bottom)]`}
      >
        {mobileBottomItems.map(([to, icon, label]) => {
          const active = isActive(to);
          return (
            <Link
              key={to}
              to={to}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center font-label text-[11px] sm:text-label-sm ${
                active ? 'text-primary' : 'text-on-surface-muted'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {icon}
              </span>
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </div>
  );
}
