import React from 'react';
import { Link } from 'react-router-dom';

export default function SessionExpired() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface">
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>
      <header className="bg-surface border-b border-outline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="min-h-[44px] inline-flex items-center font-display text-headline-md text-primary">
            Lakshy Saree Draping · Admin
          </Link>
          <Link to="/admin/login" className="min-h-[44px] inline-flex items-center font-label text-label-md text-primary hover:underline">
            Admin Sign In
          </Link>
        </div>
      </header>

      <main id="main-content" className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-surface border border-outline rounded-lg p-8 text-center flex flex-col items-center gap-5">
          <div className="w-14 h-14 rounded-full bg-warning-container text-warning flex items-center justify-center">
            <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">lock_clock</span>
          </div>
          <span className="px-3 py-1 rounded-full bg-surface-container border border-outline font-label text-label-sm uppercase text-on-surface-muted">
            Protected Admin Route
          </span>
          <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
            Admin Session Expired or Access Denied
          </h1>
          <p className="font-body text-body-md text-on-surface-muted">
            Your admin session has timed out or you do not have permission to view this protected page. Please sign in again to continue managing booking requests.
          </p>
          <div className="flex flex-col gap-3 w-full pt-2">
            <Link
              to="/admin/login"
              className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">login</span>
              <span>Return to Admin Login</span>
            </Link>
            <Link
              to="/"
              className="min-h-[44px] w-full inline-flex items-center justify-center px-5 py-2.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-lg hover:bg-surface-container"
            >
              Return to Public Website
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
