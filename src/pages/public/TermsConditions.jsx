import React from 'react';
import PublicLayout from '../../components/layout/PublicLayout';
import Breadcrumb from '../../components/common/Breadcrumb';
import usePageMeta from '../../hooks/usePageMeta';

export default function TermsConditions() {
  usePageMeta({
    title: 'Terms & Conditions | Lakshy Saree Draping',
    description: 'Terms and conditions for Lakshy Saree Draping pre-pleating and bridal draping bookings.',
  });
  return (
    <PublicLayout>
      <div className="py-12 md:py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 mb-4">
          <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Terms & Conditions' }]} />
        </div>
        <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 bg-surface border border-outline rounded-lg p-6 md:p-10 flex flex-col gap-6">
          <div className="border-b border-outline pb-4">
            <p className="font-label text-label-md uppercase tracking-widest text-antique-gold-text mb-1">Booking &amp; Service Terms</p>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface">Terms &amp; Conditions</h1>
            <p className="font-body text-body-sm text-on-surface-muted mt-1">
              Draft Policy Text — Pending Final Owner Approval · Lakshy Saree Draping
            </p>
          </div>

          <section className="flex flex-col gap-2">
            <h2 className="font-headline text-headline-md text-on-surface">1. Request-Based Bookings</h2>
            <p className="font-body text-body-md text-on-surface-muted">
              Submitting a Pre-Pleating or Bridal &amp; Event Draping form creates a booking request only. Bookings are confirmed solely after the business owner verifies availability and confirms directly with you via WhatsApp or phone.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-headline text-headline-md text-on-surface">2. Pricing &amp; Offline Payments</h2>
            <p className="font-body text-body-md text-on-surface-muted">
              Service quotes and any advance payment terms are communicated directly upon booking review. Payments are handled offline (UPI or cash); no online checkout is processed on this website.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-headline text-headline-md text-on-surface">3. Saree Handover &amp; Care</h2>
            <p className="font-body text-body-md text-on-surface-muted">
              For saree pre-pleating, handover is arranged via customer drop-off and collection at Lakshy Saree Draping Studio, No. 38, 7th Street, West Anna Nagar, Narayanapuram, Pallikaranai, Chennai - 600100 or customer-arranged Porter / courier. Please note any delicate zari, embroidery, or fabric sensitivity in your booking form.
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-headline text-headline-md text-on-surface">4. Changes &amp; Cancellations</h2>
            <p className="font-body text-body-md text-on-surface-muted">
              To reschedule, modify session timings, or cancel a request, please contact Lakshy Saree Draping directly at 8946092718 with your Booking Reference ID.
            </p>
          </section>
        </article>
      </div>
    </PublicLayout>
  );
}
