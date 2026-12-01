import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import BackButton from '../../components/common/BackButton';

export default function EnquiryResult() {
  const [outcome, setOutcome] = useState('success');
  const isOk = outcome === 'success';

  return (
    <PublicLayout>
      <div className="py-12 md:py-16 px-4 sm:px-6 flex items-center justify-center">
        <div className="max-w-xl w-full flex flex-col gap-6">
          <BackButton fallbackTo="/contact" label="Back to Contact" className="self-start" />
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setOutcome('success')}
              className={
                isOk
                  ? 'min-h-[44px] px-4 py-2 rounded-full bg-primary text-on-primary font-label text-label-md'
                  : 'min-h-[44px] px-4 py-2 rounded-full bg-surface border border-outline text-on-surface-muted font-label text-label-md hover:border-antique-gold'
              }
            >
              Enquiry Sent State
            </button>
            <button
              type="button"
              onClick={() => setOutcome('error')}
              className={
                !isOk
                  ? 'min-h-[44px] px-4 py-2 rounded-full bg-primary text-on-primary font-label text-label-md'
                  : 'min-h-[44px] px-4 py-2 rounded-full bg-surface border border-outline text-on-surface-muted font-label text-label-md hover:border-antique-gold'
              }
            >
              Submission Failed State
            </button>
          </div>

          {isOk ? (
            <section className="bg-surface border border-outline rounded-lg p-6 sm:p-10 text-center flex flex-col items-center gap-5">
              <div className="w-14 h-14 rounded-full bg-success-container text-success flex items-center justify-center">
                <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">mark_email_read</span>
              </div>
              <div>
                <p className="font-label text-label-md uppercase tracking-widest text-antique-gold-text mb-1">General Enquiry</p>
                <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface">Enquiry Received</h1>
              </div>
              <p className="font-body text-body-md text-on-surface-muted">
                Thank you for reaching out to Lakshy Saree Draping. Your message has been sent to our team—we acknowledge general enquiries within 3 business days.
              </p>
              <div className="bg-surface-container-low border border-outline rounded p-4 w-full text-left font-body text-body-sm text-on-surface-muted">
                Need a faster answer for an upcoming Muhurtham or saree drop-off? Open a WhatsApp chat draft or call 8946092718 directly.
              </div>
              <div className="flex flex-col gap-3 w-full pt-2">
                <a
                  href="https://wa.me/918946092718?text=Hello%20Lakshy%20Saree%20Draping%2C%20I%20just%20sent%20a%20general%20enquiry."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-success text-on-success font-label text-label-lg hover:opacity-90"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">chat</span>
                  <span>Message on WhatsApp</span>
                </a>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Link
                    to="/contact"
                    className="min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-lg hover:bg-surface-container"
                  >
                    Return to Contact
                  </Link>
                  <Link
                    to="/services"
                    className="min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary"
                  >
                    Explore Saree Services
                  </Link>
                </div>
              </div>
            </section>
          ) : (
            <section className="bg-surface border border-error rounded-lg p-6 sm:p-10 text-center flex flex-col items-center gap-5">
              <div className="w-14 h-14 rounded-full bg-error-container text-error flex items-center justify-center">
                <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">error</span>
              </div>
              <div>
                <p className="font-label text-label-md uppercase tracking-widest text-error mb-1">Submission Error</p>
                <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
                  We Could Not Send Your Enquiry
                </h1>
              </div>
              <p className="font-body text-body-md text-on-surface-muted">
                A temporary connection issue prevented your enquiry from reaching us. Please retry, or reach out directly via WhatsApp or phone.
              </p>
              <div className="flex flex-col gap-3 w-full pt-2">
                <button
                  type="button"
                  onClick={() => setOutcome('success')}
                  className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">refresh</span>
                  <span>Retry Submission</span>
                </button>
                <Link
                  to="/contact"
                  className="min-h-[44px] w-full inline-flex items-center justify-center px-5 py-2.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-lg hover:bg-surface-container"
                >
                  Return to Contact Form
                </Link>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <a
                    href="https://wa.me/918946092718?text=Hello%20Lakshy%20Saree%20Draping%2C%20I%20have%20an%20enquiry."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-success text-on-success font-label text-label-md"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">chat</span>
                    <span>Message on WhatsApp Instead</span>
                  </a>
                  <a
                    href="tel:+918946092718"
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-md"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">call</span>
                    <span>Call 8946092718</span>
                  </a>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
