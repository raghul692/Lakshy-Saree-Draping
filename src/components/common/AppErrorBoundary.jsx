import React, { Component } from 'react';

export default class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message ? String(error.message).slice(0, 140) : 'Unexpected render interruption',
    };
  }

  componentDidCatch(error, info) {
    if (typeof console !== 'undefined' && console.error) {
      console.error('AppErrorBoundary caught:', error, info);
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-on-surface px-4 py-12">
        <div className="max-w-lg w-full bg-surface border border-antique-gold/60 rounded-lg p-7 sm:p-10 text-center flex flex-col items-center gap-5 shadow-sm">
          <span className="font-mono text-label-sm uppercase tracking-widest text-antique-gold-text px-3 py-1 rounded bg-silk-warm border border-antique-gold/40">
            Studio Recovery
          </span>
          <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
            Something Interrupted This View
          </h1>
          <p className="font-body text-body-md text-on-surface-muted">
            Your booking draft (if any) remains safely stored on this device. Reload the page or reach Mrs. Poonguzhali directly on WhatsApp.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 w-full pt-1">
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
              className="flex-1 min-h-[44px] px-5 py-2.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-lg hover:bg-surface-container"
            >
              Try Again
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="flex-1 min-h-[44px] px-5 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary"
            >
              Reload Page
            </button>
            <a
              href="https://wa.me/918946092718?text=Hello%20Lakshy%20Saree%20Draping%2C%20I%20need%20help%20with%20my%20booking."
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-h-[44px] px-5 py-2.5 rounded border border-antique-gold bg-silk-warm text-primary font-label text-label-lg hover:bg-gold-container/50 inline-flex items-center justify-center"
            >
              Chat on WhatsApp
            </a>
          </div>
          <a href="/" className="font-label text-label-md text-on-surface-muted hover:text-primary underline">
            Return to Home Page
          </a>
        </div>
      </div>
    );
  }
}
