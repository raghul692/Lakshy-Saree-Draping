import React from 'react';
import AdminLayout from '../../components/layout/AdminLayout';
import { useReviews } from '../../context/ReviewsContext';
import { useToast } from '../../context/ToastContext';

export default function ReviewsModeration() {
  const { reviews, stats, isLiveBackend, toggleHideReview, deleteReview } = useReviews();
  const { showToast } = useToast();
  const [confirmDeleteId, setConfirmDeleteId] = React.useState(null);

  const handleToggleHide = async (rev) => {
    const nextHidden = !rev.is_hidden;
    await toggleHideReview(rev.id, nextHidden);
    showToast(nextHidden ? 'Review hidden from public website.' : 'Review restored to public website.', 'info');
  };

  const handleDelete = async (rev) => {
    await deleteReview(rev.id);
    setConfirmDeleteId(null);
    showToast(`Deleted review by ${rev.name}.`, 'success');
  };

  return (
    <AdminLayout title="Reviews Moderation">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Customer Reviews Moderation</h1>
          <p className="font-body text-body-sm text-on-surface-muted">
            Average Rating: <strong className="text-primary">{stats.avg} ★</strong> ({stats.total} visible, {stats.verifiedCount} verified) · Mode:{' '}
            <span className="font-mono text-antique-gold-text">
              {isLiveBackend ? 'Supabase Realtime' : 'Local Storage Fallback'}
            </span>
          </p>
        </div>
      </div>

      {reviews.length === 0 ? (
        <div className="bg-surface border border-outline rounded-lg p-10 text-center">
          <p className="font-headline text-headline-md text-on-surface">No Customer Reviews Yet</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {reviews.map((rev) => (
            <article
              key={rev.id}
              className={`bg-surface border rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                rev.is_hidden ? 'border-outline opacity-65 bg-surface-container-low' : 'border-outline'
              }`}
            >
              <div className="flex flex-col gap-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-body-sm text-antique-gold-text font-semibold">{rev.rating} ★</span>
                  <span className="font-title text-title-md text-on-surface">{rev.headline}</span>
                  {rev.verified_booking && (
                    <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-[11px]">
                      Verified ({rev.booking_ref})
                    </span>
                  )}
                  {rev.is_hidden && (
                    <span className="px-2 py-0.5 rounded-full bg-error-container text-on-error-container font-label text-[11px]">
                      Hidden
                    </span>
                  )}
                </div>
                <p className="font-body text-body-sm text-on-surface-muted">{rev.review_text}</p>
                <p className="font-body text-body-sm text-on-surface-muted">
                  <strong className="text-on-surface">{rev.name}</strong> · {rev.occasion_city} · {rev.service_type} · Helpful ({rev.helpful_count || 0})
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleHide(rev)}
                  className="min-h-[40px] px-4 rounded border border-outline-strong bg-surface text-primary font-label text-label-sm hover:bg-surface-container"
                >
                  {rev.is_hidden ? 'Unhide' : 'Hide'}
                </button>
                {confirmDeleteId === rev.id ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleDelete(rev)}
                      className="min-h-[40px] px-3 rounded bg-error text-on-error font-label text-label-sm"
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="min-h-[40px] px-3 rounded border border-outline font-label text-label-sm"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(rev.id)}
                    className="min-h-[40px] px-4 rounded border border-error/40 bg-error-container text-on-error-container font-label text-label-sm hover:opacity-90"
                  >
                    Delete
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
