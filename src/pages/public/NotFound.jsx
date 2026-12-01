import React from 'react';
import { Link } from 'react-router-dom';
import BackButton from '../../components/common/BackButton';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface">
      <header className="bg-surface border-b border-outline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <BackButton fallbackTo="/" label="Back" />
          <Link to="/" className="font-display text-headline-md text-primary">
            Lakshy Saree Draping
          </Link>
          <Link to="/" className="font-label text-label-lg text-primary hover:underline">
            Return Home
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-lg w-full bg-surface border border-outline rounded-lg p-8 sm:p-10 text-center flex flex-col items-center gap-5">
          <span className="font-mono text-label-md uppercase tracking-widest text-antique-gold-text px-3 py-1 rounded bg-surface-container border border-outline">
            Error 404
          </span>
          <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface">Page Not Found</h1>
          <p className="font-body text-body-md text-on-surface-muted">
            The page you are looking for may have moved or does not exist. You can return to the home page, browse our services, or contact Lakshy Saree Draping directly.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 w-full pt-2">
            <Link
              to="/"
              className="flex-1 min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary"
            >
              Go to Home Page
            </Link>
            <Link
              to="/services"
              className="flex-1 min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-lg hover:bg-surface-container"
            >
              Browse Services
            </Link>
          </div>
          <Link to="/contact" className="font-label text-label-md text-on-surface-muted hover:text-primary underline">
            Contact Us
          </Link>
        </div>
      </main>
    </div>
  );
}
