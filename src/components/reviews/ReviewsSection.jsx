import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useReviews } from '../../context/ReviewsContext';
import { useBooking } from '../../context/BookingContext';
import { useToast } from '../../context/ToastContext';
import SkeletonLoader from '../loaders/SkeletonLoader';
import { trackEvent } from '../../lib/analytics';
import ModalDialog from '../common/ModalDialog';
import LoadingButton from '../loaders/LoadingButton';

const RATING_LABELS = {
  1: '1 — Poor',
  2: '2 — Fair',
  3: '3 — Good',
  4: '4 — Very Good',
  5: '5 — Exceptional',
};

function formatRelativeDate(iso) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 2) return 'Just now';
  if (mins < 60) return `${mins} mins ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs > 1 ? 's' : ''} ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return '1 day ago';
  if (days < 30) return `${days} days ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function StarRow({ rating, size = 'text-[18px]' }) {
  return (
    <div
      role="img"
      className="inline-flex items-center gap-0.5 text-antique-gold-text"
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className={`material-symbols-outlined ${size}`}
          style={{ fontVariationSettings: n <= rating ? "'FILL' 1" : "'FILL' 0" }}
          aria-hidden="true"
        >
          star
        </span>
      ))}
    </div>
  );
}

export default function ReviewsSection({ defaultService = 'All', compact = false }) {
  const { visibleReviews, helpfulIds, stats, loading, addReview, toggleHelpful } = useReviews();
  const { getBookingByRef } = useBooking();
  const { showToast } = useToast();

  const [starFilter, setStarFilter] = useState(null);
  const [serviceFilter, setServiceFilter] = useState(defaultService);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [expandedIds, setExpandedIds] = useState({});
  const [activeSlide, setActiveSlide] = useState(0);
  const trackRef = useRef(null);
  const dragRef = useRef({ down: false, startX: 0, scrollLeft: 0 });

  const [modalOpen, setModalOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [name, setName] = useState('');
  const [occasionCity, setOccasionCity] = useState('');
  const [serviceType, setServiceType] = useState(
    defaultService !== 'All' ? defaultService : 'Bridal Draping'
  );
  const [bookingRef, setBookingRef] = useState('');
  const [headline, setHeadline] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formErr, setFormErr] = useState('');

  useEffect(() => {
    setServiceFilter(defaultService);
  }, [defaultService]);

  const normalizedRef = bookingRef.trim().toUpperCase();
  const isVerifiedRef = Boolean(normalizedRef && getBookingByRef(normalizedRef));

  const filteredReviews = useMemo(() => {
    return visibleReviews.filter((r) => {
      if (starFilter && Number(r.rating) !== starFilter) return false;
      if (serviceFilter !== 'All' && r.service_type !== serviceFilter) return false;
      if (verifiedOnly && !r.verified_booking) return false;
      return true;
    });
  }, [visibleReviews, starFilter, serviceFilter, verifiedOnly]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !occasionCity.trim() || !headline.trim() || !reviewText.trim()) {
      setFormErr('Please fill in your name, occasion/city, review headline, and review details.');
      return;
    }
    setFormErr('');
    setSubmitting(true);
    try {
      await addReview({
        name,
        occasion_city: occasionCity,
        service_type: serviceType,
        booking_ref: normalizedRef,
        verified_booking: isVerifiedRef,
        rating,
        headline,
        review_text: reviewText,
      });
      trackEvent('review_submitted', {
        rating,
        service_type: serviceType,
        verified_booking: isVerifiedRef,
      });
      showToast('Thank you! Your review is now live.', 'success');
      setModalOpen(false);
      setName('');
      setOccasionCity('');
      setBookingRef('');
      setHeadline('');
      setReviewText('');
      setRating(5);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className={compact ? '' : 'py-16 md:py-24 bg-silk-warm/45 border-b border-outline'}>
      <div className={compact ? 'flex flex-col gap-8' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-10'}>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="font-label text-label-md uppercase tracking-[0.2em] text-antique-gold-text mb-2">
              Verified Client Reviews
            </p>
            <h2 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
              Loved by Brides &amp; Silk Connoisseurs
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="btn-sheen relative min-h-[44px] px-6 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary self-start md:self-auto inline-flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">rate_review</span>
            <span>Write a Review</span>
          </button>
        </div>

        {/* Rating Summary & Breakdown Dashboard */}
        <div className="bg-surface border border-antique-gold/40 rounded-lg p-6 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-4 flex flex-col items-start gap-2 border-b lg:border-b-0 lg:border-r border-outline pb-6 lg:pb-0 lg:pr-6">
            <div className="flex items-baseline gap-3">
              <span className="font-display text-display-lg text-primary leading-none tabular-nums">{stats.avg}</span>
              <span className="font-label text-label-md text-on-surface-muted">out of 5</span>
            </div>
            <StarRow rating={Math.round(Number(stats.avg))} size="text-[22px]" />
            <p className="font-body text-body-sm text-on-surface-muted mt-1">
              Based on <strong className="text-on-surface">{stats.total}</strong> boutique reviews ({stats.verifiedCount} verified bookings)
            </p>
          </div>

          <div className="lg:col-span-8 flex flex-col gap-2.5">
            {stats.breakdown.map((row) => {
              const isSelected = starFilter === row.star;
              return (
                <button
                  key={row.star}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setStarFilter((prev) => (prev === row.star ? null : row.star))}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-2 py-1.5 rounded transition-colors text-left ${
                    isSelected ? 'bg-silk-warm ring-1 ring-antique-gold' : 'hover:bg-surface-container-low'
                  }`}
                >
                  <span className="font-mono text-body-sm text-primary w-12 shrink-0">{row.star} ★</span>
                  <div className="flex-1 h-2.5 rounded-full bg-surface-container-high overflow-hidden">
                    <div
                      className="h-full w-full rounded-full bg-antique-gold origin-left transition-transform duration-300"
                      style={{ transform: `scaleX(${Math.max(0, Math.min(1, (row.pct || 0) / 100))})` }}
                    />
                  </div>
                  <span className="font-mono text-body-sm text-on-surface-muted w-14 text-right shrink-0">
                    {row.pct}% ({row.count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {['All', 'Bridal Draping', 'Saree Pre-Pleating', 'Wedding & Event Draping'].map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={serviceFilter === cat}
              onClick={() => setServiceFilter(cat)}
              className={
                serviceFilter === cat
                  ? 'min-h-[44px] px-4 rounded-full bg-primary text-on-primary font-label text-label-sm'
                  : 'min-h-[44px] px-4 rounded-full bg-surface border border-outline text-on-surface-muted font-label text-label-sm hover:border-antique-gold'
              }
            >
              {cat}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={verifiedOnly}
            onClick={() => setVerifiedOnly((v) => !v)}
            className={
              verifiedOnly
                ? 'min-h-[44px] px-4 rounded-full bg-success text-on-success font-label text-label-sm inline-flex items-center gap-1.5'
                : 'min-h-[44px] px-4 rounded-full bg-surface border border-outline text-on-surface-muted font-label text-label-sm hover:border-success inline-flex items-center gap-1.5'
            }
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">verified_user</span>
            <span>Verified Only</span>
          </button>
          {starFilter && (
            <button
              type="button"
              onClick={() => setStarFilter(null)}
              className="min-h-[44px] px-3 rounded-full border border-antique-gold text-primary font-label text-label-sm"
            >
              Clear {starFilter}★ Filter ×
            </button>
          )}
        </div>

        {/* Live Review Feed — Manual Swipe + Prev/Next Carousel */}
        {loading && filteredReviews.length === 0 ? (
          <div className="flex gap-5 overflow-hidden py-2">
            <SkeletonLoader variant="review" count={3} />
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="bg-surface border border-outline rounded-lg p-8 text-center flex flex-col items-center gap-3">
            <p className="font-headline text-headline-md text-on-surface">No reviews match this filter yet</p>
            <button
              type="button"
              onClick={() => {
                setStarFilter(null);
                setServiceFilter('All');
                setVerifiedOnly(false);
              }}
              className="min-h-[44px] px-4 rounded border border-outline-strong text-primary font-label text-label-sm"
            >
              Reset Filters
            </button>
          </div>
        ) : (() => {
          const renderCard = (rev, key, isMarquee) => {
            const isHelpful = helpfulIds.includes(rev.id);
            const isExpanded = Boolean(expandedIds[rev.id]);
            const isLong = String(rev.review_text || '').length > 180 || String(rev.owner_reply || '').length > 110;
            const initial = (rev.name || 'L').trim().charAt(0).toUpperCase();
            return (
              <article
                key={key}
                className={`${
                  isMarquee ? 'w-[300px] sm:w-[360px] shrink-0' : ''
                } relative bg-surface/95 backdrop-blur-xs border border-antique-gold/35 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-xs hover:border-antique-gold hover:shadow-md hover:-translate-y-0.5 transition-all duration-300`}
              >
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StarRow rating={rev.rating} />
                    <div className="flex items-center gap-1.5">
                      {rev.verified_booking && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-[11px]">
                          <span className="material-symbols-outlined text-[13px]" aria-hidden="true">verified_user</span>
                          <span>Verified Booking</span>
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full bg-silk-warm border border-antique-gold/40 font-label text-[11px] text-primary">
                        {rev.service_type}
                      </span>
                    </div>
                  </div>

                  <div className="relative">
                    <span
                      aria-hidden="true"
                      className="font-display text-display-md text-antique-gold/25 leading-none select-none absolute -top-2 -right-1"
                    >
                      &rdquo;
                    </span>
                    <h3 className="font-headline text-headline-sm sm:text-headline-md text-on-surface pr-5">
                      {rev.headline}
                    </h3>
                  </div>

                  <p className={`font-body text-body-md text-on-surface-muted text-pretty ${isExpanded ? '' : 'line-clamp-4'}`}>
                    {rev.review_text}
                  </p>

                  {rev.owner_reply && (
                    <div className="rounded border-l-2 border-antique-gold bg-silk-warm/70 px-3 py-2 text-[12px]">
                      <span className="font-label text-[10px] uppercase tracking-wider text-antique-gold-text block">
                        Reply from Mrs. Poonguzhali
                      </span>
                      <p className={`font-body text-on-surface ${isExpanded ? '' : 'line-clamp-2'}`}>{rev.owner_reply}</p>
                    </div>
                  )}

                  {isLong && (
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedIds((prev) => ({ ...prev, [rev.id]: !prev[rev.id] }))}
                      className="self-start min-h-[44px] -my-2 font-label text-label-sm text-primary hover:underline"
                    >
                      {isExpanded ? 'Show less' : 'Read full review'}
                    </button>
                  )}
                </div>

                <div className="pt-3 border-t border-outline flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className="w-9 h-9 rounded-full bg-plum-deep text-gold-container font-display text-title-md font-semibold flex items-center justify-center shrink-0 border border-antique-gold/40"
                    >
                      {initial}
                    </span>
                    <div className="min-w-0">
                      <p className="font-title text-body-md text-on-surface truncate">{rev.name}</p>
                      <p className="font-body text-[12px] text-on-surface-muted truncate">
                        {rev.occasion_city} · {formatRelativeDate(rev.created_at)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-pressed={isHelpful}
                    aria-label={`Mark review by ${rev.name} as helpful (${rev.helpful_count || 0})`}
                    onClick={() => toggleHelpful(rev.id)}
                    className={`min-h-[44px] px-3 rounded-full border font-label text-[12px] inline-flex items-center gap-1 shrink-0 transition-colors ${
                      isHelpful
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface border-outline-strong text-on-surface-muted hover:border-antique-gold hover:text-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">thumb_up</span>
                    <span>({rev.helpful_count || 0})</span>
                  </button>
                </div>
              </article>
            );
          };

          const scrollByCard = (dir) => {
            const el = trackRef.current;
            if (!el) return;
            const step = Math.min(380, Math.max(280, el.clientWidth * 0.8));
            el.scrollBy({ left: dir * step, behavior: 'smooth' });
          };

          const scrollToSlide = (idx) => {
            const el = trackRef.current;
            if (!el) return;
            const card = el.children[idx];
            if (card) {
              el.scrollTo({ left: card.offsetLeft, behavior: 'smooth' });
              setActiveSlide(idx);
            }
          };

          const handleTrackScroll = () => {
            const el = trackRef.current;
            if (!el || !el.children.length) return;
            const scrollX = el.scrollLeft;
            let closest = 0;
            let minDiff = Infinity;
            Array.from(el.children).forEach((child, i) => {
              const diff = Math.abs(child.offsetLeft - scrollX);
              if (diff < minDiff) {
                minDiff = diff;
                closest = i;
              }
            });
            setActiveSlide(closest);
          };

          return (
            <div className="flex flex-col gap-4">
              {/* Manual Carousel Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-mono text-body-sm text-on-surface-muted tabular-nums">
                  Review {Math.min(activeSlide + 1, filteredReviews.length)} of {filteredReviews.length} · Swipe or use arrows
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => scrollByCard(-1)}
                    aria-label="Previous review"
                    className="min-w-[44px] min-h-[44px] rounded-full border border-antique-gold/60 bg-surface text-primary flex items-center justify-center hover:bg-silk-warm transition-colors"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollByCard(1)}
                    aria-label="Next review"
                    className="min-w-[44px] min-h-[44px] rounded-full border border-antique-gold/60 bg-surface text-primary flex items-center justify-center hover:bg-silk-warm transition-colors"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span>
                  </button>
                </div>
              </div>

              {/* Touch-Swipeable & Mouse-Draggable Snap Track */}
              <div
                ref={trackRef}
                onScroll={handleTrackScroll}
                onMouseDown={(e) => {
                  const el = trackRef.current;
                  if (!el) return;
                  dragRef.current = { down: true, startX: e.pageX - el.offsetLeft, scrollLeft: el.scrollLeft };
                }}
                onMouseMove={(e) => {
                  const el = trackRef.current;
                  if (!el || !dragRef.current.down) return;
                  e.preventDefault();
                  const x = e.pageX - el.offsetLeft;
                  el.scrollLeft = dragRef.current.scrollLeft - (x - dragRef.current.startX) * 1.2;
                }}
                onMouseUp={() => {
                  dragRef.current.down = false;
                }}
                onMouseLeave={() => {
                  dragRef.current.down = false;
                }}
                className="flex gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar py-2 cursor-grab active:cursor-grabbing"
              >
                {filteredReviews.map((rev) => (
                  <div key={rev.id} className="snap-start shrink-0 flex">
                    {renderCard(rev, rev.id, true)}
                  </div>
                ))}
              </div>

              {/* Dot Indicators */}
              {filteredReviews.length > 1 && (() => {
                const slides = filteredReviews.slice(0, 12);
                return (
                  <div className="flex items-center justify-center gap-1 pt-1" role="tablist" aria-label="Review slides">
                    {slides.map((rev, idx) => (
                      <button
                        key={rev.id}
                        type="button"
                        role="tab"
                        tabIndex={activeSlide === idx ? 0 : -1}
                        aria-selected={activeSlide === idx}
                        aria-label={`Go to review ${idx + 1}`}
                        onClick={() => scrollToSlide(idx)}
                        onKeyDown={(e) => {
                          const tabs = e.currentTarget.parentElement?.querySelectorAll('[role="tab"]');
                          if (!tabs || tabs.length === 0) return;
                          let nextIdx = null;
                          if (e.key === 'ArrowRight') nextIdx = (idx + 1) % slides.length;
                          else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + slides.length) % slides.length;
                          else if (e.key === 'Home') nextIdx = 0;
                          else if (e.key === 'End') nextIdx = slides.length - 1;
                          if (nextIdx !== null) {
                            e.preventDefault();
                            scrollToSlide(nextIdx);
                            tabs[nextIdx]?.focus();
                          }
                        }}
                        className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center group"
                      >
                        <span
                          aria-hidden="true"
                          className={`h-2 rounded-full transition-all block ${
                            activeSlide === idx ? 'w-6 bg-primary' : 'w-2 bg-outline-strong group-hover:bg-antique-gold'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                );
              })()}
            </div>
          );
        })()}
      </div>

      {/* Write a Review Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        titleId="write-review-title"
        maxWidthClass="max-w-lg"
      >
        <div className="flex items-center justify-between gap-3 border-b border-outline pb-3">
          <div>
            <span className="font-label text-label-sm uppercase tracking-widest text-antique-gold-text block">
              Share Your Experience
            </span>
            <h3 id="write-review-title" className="font-headline text-headline-md text-on-surface">
              Write a Boutique Review
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            aria-label="Close review modal"
            className="min-w-[44px] min-h-[44px] rounded border border-outline-strong flex items-center justify-center text-on-surface-muted hover:text-primary"
          >
            <span className="material-symbols-outlined" aria-hidden="true">close</span>
          </button>
        </div>

        {formErr && (
          <div role="alert" className="bg-error-container border border-error rounded p-3 text-body-sm text-on-error-container">
            {formErr}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <div>
            <span className="font-label text-label-md text-on-surface block mb-1.5">Your Rating *</span>
            <div className="flex items-center gap-2">
              <div role="radiogroup" aria-label="Star rating" className="flex items-center gap-1" onMouseLeave={() => setHoverRating(0)}>
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= (hoverRating || rating);
                  return (
                    <button
                      key={star}
                      type="button"
                      role="radio"
                      aria-checked={rating === star}
                      onMouseEnter={() => setHoverRating(star)}
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-antique-gold-text transition-transform hover:scale-110"
                    >
                          <span
                            className="material-symbols-outlined text-[28px]"
                            style={{ fontVariationSettings: active ? "'FILL' 1" : "'FILL' 0" }}
                            aria-hidden="true"
                          >
                            star
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <span className="font-label text-label-sm text-primary">
                    {RATING_LABELS[hoverRating || rating]}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">Your Name *</span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Divya S."
                    className="min-h-[44px] px-3.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">Occasion / City *</span>
                  <input
                    type="text"
                    required
                    value={occasionCity}
                    onChange={(e) => setOccasionCity(e.target.value)}
                    placeholder="e.g., Muhurtham Bride · Chennai"
                    className="min-h-[44px] px-3.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">Service Taken *</span>
                  <select
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value)}
                    className="min-h-[44px] px-3.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md"
                  >
                    <option value="Bridal Draping">Bridal Draping</option>
                    <option value="Saree Pre-Pleating">Saree Pre-Pleating</option>
                    <option value="Wedding & Event Draping">Wedding &amp; Event Draping</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-on-surface">Booking Ref (Optional)</span>
                  <input
                    type="text"
                    value={bookingRef}
                    onChange={(e) => setBookingRef(e.target.value)}
                    placeholder="e.g., LSD-2026-0042"
                    className="min-h-[44px] px-3.5 rounded bg-surface border border-outline-strong text-on-surface font-mono text-mono-md uppercase"
                  />
                </label>
              </div>

              {isVerifiedRef && (
                <p className="inline-flex items-center gap-1.5 text-body-sm text-success font-medium">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">verified_user</span>
                  <span>Booking {normalizedRef} matched — Verified Booking badge will be attached!</span>
                </p>
              )}

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">Review Headline *</span>
                <input
                  type="text"
                  required
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="e.g., Crisp pleats all day with zero pin marks"
                  className="min-h-[44px] px-3.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">Detailed Review *</span>
                <textarea
                  rows={3}
                  required
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="Share how the saree draping or pre-pleating held up for your event..."
                  className="p-3.5 rounded bg-surface border border-outline-strong text-on-surface font-body text-body-md"
                />
              </label>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-outline">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] px-5 rounded border border-outline-strong font-label text-label-md text-on-surface"
                >
                  Cancel
                </button>
                <LoadingButton type="submit" loading={submitting} loadingText="Publishing Review...">
                  Publish Review
                </LoadingButton>
              </div>
            </form>
      </ModalDialog>
    </section>
  );
}
