import React from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/layout/PublicLayout';
import Breadcrumb from '../../components/common/Breadcrumb';
import usePageMeta from '../../hooks/usePageMeta';

export default function PrivacyPolicy() {
  usePageMeta({
    title: 'Privacy Policy | Lakshy Saree Draping',
    description: 'Privacy policy for Lakshy Saree Draping client bookings and enquiries.',
  });
  return (
    <PublicLayout>
      <div className="py-12 md:py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 mb-4">
          <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Privacy Policy' }]} />
        </div>
        <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 bg-surface border border-outline rounded-lg p-6 md:p-10 flex flex-col gap-6">
          <div className="border-b border-outline pb-4">
            <p className="font-label text-label-md uppercase tracking-widest text-antique-gold-text mb-1">Legal &amp; Trust</p>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface">Privacy Policy</h1>
            <p className="font-body text-body-sm text-on-surface-muted mt-1">
              Draft Policy Text — Pending Final Owner Approval · Lakshy Saree Draping
            </p>
          </div>

          <section className="flex flex-col gap-2">
            <h2 className="font-headline text-headline-md text-on-surface">1. Information We Collect</h2>
            <p className="font-body text-body-md text-on-surface-muted">
              When you submit a saree pre-pleating request, bridal/event draping request, or general enquiry, we collect your name, mobile number, optional email address, preferred contact method, and service details (such as saree count, event dates, and venue address).
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-headline text-headline-md text-on-surface">2. How We Use Your Information</h2>
            <p className="font-body text-body-md text-on-surface-muted">
              Your details are used solely to review availability, contact you via WhatsApp or phone to confirm your booking, and coordinate saree handover or on-site draping. Optional marketing updates are sent only if you explicitly opt in.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-headline text-headline-md text-on-surface">3. Data Protection &amp; Access</h2>
            <p className="font-body text-body-md text-on-surface-muted">
              Customer phone numbers, email addresses, and venue addresses are restricted to authorized Lakshy Saree Draping business administration and are never published publicly or sold to third parties.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-headline text-headline-md text-on-surface">4. Contact for Privacy Enquiries</h2>
            <p className="font-body text-body-md text-on-surface-muted">
              To request an update or deletion of your contact information, please reach us at 8946092718 or via our{' '}
              <Link to="/contact" className="text-primary underline">Contact page</Link>.
            </p>
          </section>
        </article>
      </div>
    </PublicLayout>
  );
}
