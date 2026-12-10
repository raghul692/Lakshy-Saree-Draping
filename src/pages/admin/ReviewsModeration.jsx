import React, { useState, useMemo } from 'react';
import AdminLayout from '../../components/layout/AdminLayout';
import ModalDialog from '../../components/common/ModalDialog';
import { useReviews } from '../../context/ReviewsContext';
import { useToast } from '../../context/ToastContext';

const TABS = ['All', 'Pending', 'Approved', 'Hidden', 'Rejected', 'Featured', 'Needs Reply'];

export default function ReviewsModeration() {
  const {
    reviews,
    stats,
    isLiveBackend,
    toggleHideReview,
    moderateReview,
    toggleFeaturedReview,
    postOwnerReply,
    verifyBookingRefOnReview,
    deleteReview,
  } = useReviews();
  const { showToast } = useToast();

  const [filterTab, setFilterTab] = useState('All');
  const [replyOpenId, setReplyOpenId] = useState(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [verifyOpenId, setVerifyOpenId] = useState(null);
  const [verifyRefDraft, setVerifyRefDraft] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filteredReviews = useMemo(() => {
    if (filterTab === 'Pending') return reviews.filter((r) => r.status === 'Pending');
    if (filterTab === 'Approved') return reviews.filter((r) => !r.is_hidden && (!r.status || r.status === 'Approved'));
    if (filterTab === 'Hidden') return reviews.filter((r) => r.is_hidden || r.status === 'Hidden');
    if (filterTab === 'Rejected') return reviews.filter((r) => r.status === 'Rejected');
    if (filterTab === 'Featured') return reviews.filter((r) => r.is_featured);
    if (filterTab === 'Needs Reply') return reviews.filter((r) => !r.owner_reply);
    return reviews;
  }, [reviews, filterTab]);

  const handleModerate = async (rev, status, reason = '') => {
    const res = await moderateReview(rev.id, status, reason);
    if (res.ok) showToast(`Review marked ${status}.`, status === 'Approved' ? 'success' : 'info');
    else showToast(res.error || 'Failed to moderate review', 'error');
  };

  const handleToggleHide = async (rev) => {
    const res = await toggleHideReview(rev.id, !rev.is_hidden);
    if (res.ok) showToast(!rev.is_hidden ? 'Review hidden from public website.' : 'Review restored to public website.', 'info');
    else showToast(res.error || 'Failed to update visibility', 'error');
  };

  const handleToggleFeatured = async (rev) => {
    const res = await toggleFeaturedReview(rev.id, !rev.is_featured);
    if (res.ok) showToast(!rev.is_featured ? 'Marked as Featured review.' : 'Removed Featured badge.', 'success');
    else showToast(res.error || 'Failed to update featured flag', 'error');
  };

  const handleSaveReply = async (rev) => {
    const res = await postOwnerReply(rev.id, replyDraft);
    if (res.ok) {
      setReplyOpenId(null);
      setReplyDraft('');
      showToast('Owner reply saved and published below customer review.', 'success');
    } else {
      showToast(res.error || 'Failed to save owner reply', 'error');
    }
  };

  const handleVerifyRef = async (rev) => {
    const res = await verifyBookingRefOnReview(rev.id, verifyRefDraft);
    if (res.ok) {
      setVerifyOpenId(null);
      setVerifyRefDraft('');
      showToast('Booking reference verified against Supabase bookings!', 'success');
    } else {
      showToast(res.error || 'Booking reference not verified', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await deleteReview(deleteTarget.id);
    if (res.ok) {
      showToast(`Deleted review by ${deleteTarget.name}.`, 'success');
      setDeleteTarget(null);
    } else {
      showToast(res.error || 'Failed to delete review', 'error');
    }
  };

  return (
    <AdminLayout title="Reviews Moderation">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">Reviews &amp; Reputation Moderation</h1>
            <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
              Average Rating: <strong className="text-primary">{stats.avg} ★</strong> ({stats.total} visible, {stats.verifiedCount} verified) · Source:{' '}
              <span className="font-mono text-antique-gold-text">
                {isLiveBackend ? 'Supabase Realtime' : 'Offline'}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterTab(t)}
                className={`min-h-[38px] px-3.5 rounded-full font-label text-label-sm ${
                  filterTab === t
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface border border-outline text-on-surface-muted'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {filteredReviews.length === 0 ? (
          <div className="bg-surface border border-outline rounded-lg p-10 text-center">
            <p className="font-headline text-headline-md text-on-surface">No Reviews in This Filter</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {filteredReviews.map((rev) => (
              <article
                key={rev.id}
                className={`bg-surface border rounded-lg p-5 flex flex-col gap-3.5 ${
                  rev.is_hidden ? 'border-outline opacity-75 bg-surface-container-low' : 'border-outline'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-body-sm text-antique-gold-text font-semibold tabular-nums">
                        {rev.rating} ★
                      </span>
                      <span className="font-title text-title-md text-on-surface">{rev.headline}</span>
                      {rev.is_featured && (
                        <span className="px-2 py-0.5 rounded-full bg-gold-container text-on-gold-container font-label text-[11px] border border-antique-gold/50">
                          Featured
                        </span>
                      )}
                      {rev.verified_booking && (
                        <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-[11px] tabular-nums">
                          Verified ({rev.booking_ref})
                        </span>
                      )}
                      {rev.status && (
                        <span className={`px-2 py-0.5 rounded-full font-label text-[11px] ${
                          rev.status === 'Approved'
                            ? 'bg-success-container text-on-success-container'
                            : rev.status === 'Rejected'
                              ? 'bg-error-container text-on-error-container'
                              : 'bg-warning-container text-on-warning-container'
                        }`}>
                          {rev.status}
                        </span>
                      )}
                      {rev.is_hidden && rev.status !== 'Rejected' && (
                        <span className="px-2 py-0.5 rounded-full bg-error-container text-on-error-container font-label text-[11px]">
                          Hidden
                        </span>
                      )}
                    </div>
                    <p className="font-body text-body-sm text-on-surface-muted">{rev.review_text}</p>
                    {rev.moderation_reason && (
                      <p className="font-body text-[12px] text-on-surface-muted italic">
                        Moderation Note: {rev.moderation_reason}
                      </p>
                    )}
                    <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                      <strong className="text-on-surface">{rev.name}</strong> · {rev.occasion_city} · {rev.service_type} · Helpful ({rev.helpful_count || 0})
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setReplyOpenId(replyOpenId === rev.id ? null : rev.id);
                        setReplyDraft(rev.owner_reply || '');
                      }}
                      className="min-h-[38px] px-3 rounded border border-antique-gold/50 bg-silk-warm text-primary font-label text-label-sm"
                    >
                      {rev.owner_reply ? 'Edit Reply' : 'Owner Reply'}
                    </button>
                    {!rev.verified_booking && (
                      <button
                        type="button"
                        onClick={() => {
                          setVerifyOpenId(verifyOpenId === rev.id ? null : rev.id);
                          setVerifyRefDraft(rev.booking_ref || 'LSD-2026-');
                        }}
                        className="min-h-[38px] px-3 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-sm"
                      >
                        Verify Ref
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleToggleFeatured(rev)}
                      className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-sm"
                    >
                      {rev.is_featured ? 'Unfeature' : 'Feature'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleModerate(rev, 'Approved', 'Approved for public display')}
                      className="min-h-[44px] px-3 rounded border border-success/50 bg-success-container text-on-success-container font-label text-label-sm"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRejectTarget(rev);
                        setRejectReason(rev.moderation_reason || '');
                      }}
                      className="min-h-[44px] px-3 rounded border border-warning/50 bg-warning-container text-on-warning-container font-label text-label-sm"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleHide(rev)}
                      className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface text-primary font-label text-label-sm"
                    >
                      {rev.is_hidden ? 'Unhide' : 'Hide'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(rev)}
                      className="min-h-[44px] px-3 rounded border border-error/40 bg-error-container text-on-error-container font-label text-label-sm"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {rev.owner_reply && replyOpenId !== rev.id && (
                  <div className="rounded border-l-2 border-antique-gold bg-silk-warm/60 px-4 py-2.5 text-body-sm">
                    <span className="font-label text-[11px] uppercase tracking-wider text-antique-gold-text block">
                      Official Studio Reply (Mrs. Poonguzhali)
                    </span>
                    <p className="text-on-surface">{rev.owner_reply}</p>
                  </div>
                )}

                {replyOpenId === rev.id && (
                  <div className="rounded border border-outline bg-surface-container-low p-3.5 flex flex-col gap-2.5">
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-sm text-on-surface">Write Official Studio Reply</span>
                      <textarea
                        rows={2}
                        value={replyDraft}
                        onChange={(e) => setReplyDraft(e.target.value)}
                        placeholder="Thank you so much for trusting Lakshy Saree Draping for your Muhurtham..."
                        className="p-2.5 rounded border border-outline-strong bg-surface text-body-sm"
                      />
                    </label>
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setReplyOpenId(null)} className="min-h-[44px] px-3.5 rounded border border-outline text-label-sm font-label">
                        Cancel
                      </button>
                      <button type="button" onClick={() => handleSaveReply(rev)} className="min-h-[44px] px-4 rounded bg-primary text-on-primary text-label-sm font-label">
                        Publish Reply
                      </button>
                    </div>
                  </div>
                )}

                {verifyOpenId === rev.id && (
                  <div className="rounded border border-outline bg-surface-container-low p-3.5 flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      aria-label="Booking reference to verify"
                      value={verifyRefDraft}
                      onChange={(e) => setVerifyRefDraft(e.target.value)}
                      placeholder="e.g., LSD-2026-0042"
                      className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-mono text-body-sm"
                    />
                    <button type="button" onClick={() => handleVerifyRef(rev)} className="min-h-[44px] px-4 rounded bg-primary text-on-primary font-label text-label-sm">
                      Check &amp; Verify
                    </button>
                    <button type="button" onClick={() => setVerifyOpenId(null)} className="min-h-[44px] px-3 rounded border border-outline font-label text-label-sm">
                      Cancel
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>

      <ModalDialog open={Boolean(rejectTarget)} onClose={() => setRejectTarget(null)} titleId="reject-rev-title" maxWidthClass="max-w-md">
        <h2 id="reject-rev-title" className="font-headline text-headline-md text-on-surface">
          Reject Review ({rejectTarget?.name})
        </h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!rejectReason.trim()) {
              showToast('Provide a moderation reason.', 'error');
              return;
            }
            await handleModerate(rejectTarget, 'Rejected', rejectReason.trim());
            setRejectTarget(null);
            setRejectReason('');
          }}
          className="flex flex-col gap-3"
        >
          <textarea
            rows={3}
            required
            aria-label="Rejection reason"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Moderation reason (preserved in audit history)..."
            className="p-3 rounded border border-outline-strong bg-surface"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRejectTarget(null)} className="min-h-[44px] px-4 rounded border border-outline-strong font-label text-label-sm">Cancel</button>
            <button type="submit" className="min-h-[44px] px-4 rounded bg-error text-on-error font-label text-label-sm">Confirm Reject</button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} titleId="delete-review-title" maxWidthClass="max-w-md">
        <h2 id="delete-review-title" className="font-headline text-headline-md text-on-surface">
          Permanently Delete Review?
        </h2>
        <p className="font-body text-body-md text-on-surface-muted">
          Deleting the review by <strong>{deleteTarget?.name}</strong> removes it permanently from Supabase and the public testimonial marquee. Prefer <em>Hide</em> if you only wish to unpublish it temporarily.
        </p>
        <div className="flex items-center justify-end gap-3 pt-2">
          <button type="button" onClick={() => setDeleteTarget(null)} className="min-h-[44px] px-4 rounded border border-outline-strong font-label text-label-md">
            Cancel
          </button>
          <button type="button" onClick={handleDelete} className="min-h-[44px] px-4 rounded bg-error text-on-error font-label text-label-md">
            Confirm Delete
          </button>
        </div>
      </ModalDialog>
    </AdminLayout>
  );
}
