// Reviews for one game: rating breakdown, review list, and (for owners) a
// create / edit / delete form. Average rating is computed by the API from the DB.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Pencil, Trash2, Lock } from 'lucide-react';
import useFetch from '../hooks/useFetch';
import { reviewsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import { RatingStars, StarInput } from './Rating';
import { LoadingState, ErrorState, Spinner } from './StatusStates';
import { timeAgo } from '../utils';

function ReviewForm({ initial, onSubmit, onCancel, submitting }) {
  const [rating, setRating] = useState(initial?.rating || 0);
  const [text, setText] = useState(initial?.review_text || '');
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (!rating) return setError('Please choose a star rating');
    if (!text.trim()) return setError('Please write a few words about the game');
    setError('');
    return onSubmit({ rating, review_text: text.trim() });
  };

  return (
    <form onSubmit={submit} className="card space-y-4 p-5">
      <h3 className="text-lg font-semibold">{initial ? 'Edit your review' : 'Write a review'}</h3>
      <StarInput value={rating} onChange={setRating} />
      <div>
        <label htmlFor="review-text" className="sr-only">Review</label>
        <textarea id="review-text" rows={4} maxLength={5000} className="input resize-y" value={text}
                  onChange={(e) => setText(e.target.value)} placeholder="What did you think? Gameplay, story, performance…" />
        <p className="mt-1 text-right text-xs text-slate-500">{text.length}/5000</p>
      </div>
      {error && <p className="text-sm text-rose-400">{error}</p>}
      <div className="flex justify-end gap-2">
        {onCancel && <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>}
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting && <Spinner className="h-4 w-4" />} {initial ? 'Save changes' : 'Post review'}
        </button>
      </div>
    </form>
  );
}

export default function ReviewSection({ gameId, owned, onChanged }) {
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const { data, loading, error, reload } = useFetch(() => reviewsApi.forGame(gameId), [gameId]);
  const [editing, setEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const mine = data?.reviews.find((r) => r.user_id === user?.user_id);

  const after = async (promise) => {
    setSubmitting(true);
    try {
      const { message } = await promise;
      toast.success(message);
      setEditing(false);
      await reload({ silent: true });
      onChanged?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async (review) => {
    const ok = await confirm({
      title: 'Delete this review?', message: 'This permanently removes the review and its rating.', confirmText: 'Delete', danger: true,
    });
    if (ok) after(reviewsApi.remove(review.review_id));
  };

  if (loading) return <LoadingState label="Loading reviews…" className="py-10" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const { stats, reviews } = data;
  const bars = [['5', stats.five], ['4', stats.four], ['3', stats.three], ['2', stats.two], ['1', stats.one]];

  return (
    <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
      <div className="card h-fit p-5">
        <p className="text-5xl font-bold text-white">{Number(stats.avg_rating).toFixed(1)}</p>
        <RatingStars value={stats.avg_rating} size="h-5 w-5" />
        <p className="mt-1 text-sm text-slate-400">{stats.review_count} review{stats.review_count === 1 ? '' : 's'}</p>
        <div className="mt-4 space-y-1.5">
          {bars.map(([star, n]) => (
            <div key={star} className="flex items-center gap-2 text-xs text-slate-400">
              <span className="w-3">{star}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-vault-800">
                <div className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-300" style={{ width: `${stats.review_count ? (n / stats.review_count) * 100 : 0}%` }} />
              </div>
              <span className="w-5 text-right">{n}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {/* Write / edit area */}
        {!user ? (
          <div className="card flex items-center gap-3 p-4 text-sm text-slate-400">
            <Lock className="h-4 w-4" /> <span><Link to="/login" className="text-electric-light hover:underline">Log in</Link> and own this game to write a review.</span>
          </div>
        ) : !owned && !mine ? (
          <div className="card flex items-center gap-3 p-4 text-sm text-slate-400">
            <Lock className="h-4 w-4" /> Only players who own this game can review it.
          </div>
        ) : !mine ? (
          <ReviewForm onSubmit={(body) => after(reviewsApi.create(gameId, body))} submitting={submitting} />
        ) : editing ? (
          <ReviewForm initial={mine} onCancel={() => setEditing(false)} onSubmit={(body) => after(reviewsApi.update(mine.review_id, body))} submitting={submitting} />
        ) : null}

        {reviews.length === 0 ? (
          <div className="card flex flex-col items-center p-10 text-center text-slate-400">
            <MessageSquare className="mb-2 h-8 w-8" /> No reviews yet. Be the first to share your thoughts!
          </div>
        ) : reviews.map((r) => {
          const isMine = r.user_id === user?.user_id;
          return (
            <article key={r.review_id} className={`card p-5 ${isMine ? 'border-electric/40' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-electric to-violet font-bold text-white">
                    {r.username[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-white">{r.display_name || r.username} {isMine && <span className="ml-1 text-xs text-electric-light">(you)</span>}</p>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <RatingStars value={r.rating} size="h-3.5 w-3.5" />
                      <span>{timeAgo(r.created_at)}</span>
                      {new Date(r.updated_at) - new Date(r.created_at) > 1000 && <span>· edited</span>}
                    </div>
                  </div>
                </div>
                {(isMine || isAdmin) && (
                  <div className="flex gap-1">
                    {isMine && !editing && (
                      <button onClick={() => setEditing(true)} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white" aria-label="Edit review"><Pencil className="h-4 w-4" /></button>
                    )}
                    <button onClick={() => remove(r)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400" aria-label="Delete review"><Trash2 className="h-4 w-4" /></button>
                  </div>
                )}
              </div>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-300">{r.review_text}</p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
