"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { Flag, Loader2, Star, Trash2, X } from 'lucide-react';
import { auth } from '@/lib/firebase';
import {
  deleteMyReview,
  NoteReview,
  REPORT_REASONS,
  REVIEW_TAGS,
  reportNote,
  submitReview,
  subscribeReviews,
} from '@/lib/reviews';

interface NoteReviewPanelProps {
  noteId: string;
  noteTitle?: string;
  currentUserId?: string;
  /** The uploader cannot review their own note. */
  isOwnNote: boolean;
  /** Reviews are only allowed after the student downloaded the note. */
  hasDownloaded: boolean;
  onClose: () => void;
}

const Stars = ({ value, onChange, size = 20 }: { value: number; onChange?: (v: number) => void; size?: number }) => (
  <div className="flex items-center gap-0.5">
    {[1, 2, 3, 4, 5].map((n) => (
      <button
        key={n}
        type="button"
        disabled={!onChange}
        onClick={() => onChange?.(n)}
        className={`${onChange ? 'cursor-pointer' : 'cursor-default'} p-0.5`}
        aria-label={`${n} star${n === 1 ? '' : 's'}`}
      >
        <Star size={size} className={n <= value ? 'fill-amber-400 text-amber-400' : 'text-slate-300'} />
      </button>
    ))}
  </div>
);

export default function NoteReviewPanel({
  noteId,
  noteTitle,
  currentUserId,
  isOwnNote,
  hasDownloaded,
  onClose,
}: NoteReviewPanelProps) {
  const [reviews, setReviews] = useState<NoteReview[]>([]);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');
  const [reporting, setReporting] = useState(false);
  const [prefilled, setPrefilled] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeReviews(noteId, setReviews);
    return () => unsubscribe();
  }, [noteId]);

  const myReview = useMemo(
    () => reviews.find((r) => r.id === currentUserId),
    [reviews, currentUserId]
  );

  // Pre-fill the form once with the student's existing review so they can edit it
  useEffect(() => {
    if (myReview && !prefilled) {
      setRating(myReview.rating);
      setComment(myReview.comment || '');
      setTags(myReview.tags || []);
      setPrefilled(true);
    }
  }, [myReview, prefilled]);

  const canReview = !!currentUserId && !isOwnNote && hasDownloaded;

  const toggleTag = (tag: string) =>
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : prev.length < 4 ? [...prev, tag] : prev));

  const handleSubmit = async () => {
    if (!currentUserId) return;
    setSaving(true);
    setMessage(null);
    try {
      await submitReview(
        noteId,
        { uid: currentUserId, displayName: auth.currentUser?.displayName },
        { rating, comment, tags }
      );
      setMessage({ type: 'ok', text: myReview ? 'Review updated.' : 'Thanks for reviewing this note!' });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not save your review. Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!currentUserId) return;
    setSaving(true);
    setMessage(null);
    try {
      await deleteMyReview(noteId, currentUserId);
      setRating(0);
      setComment('');
      setTags([]);
      setPrefilled(false);
      setMessage({ type: 'ok', text: 'Your review was removed.' });
    } catch {
      setMessage({ type: 'error', text: 'Could not remove your review. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const handleReport = async () => {
    if (!currentUserId) return;
    setReporting(true);
    setMessage(null);
    try {
      await reportNote(noteId, currentUserId, reportReason, reportDetails);
      setShowReport(false);
      setReportDetails('');
      setMessage({ type: 'ok', text: 'Report sent. An admin will take a look.' });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not send your report. Please try again.',
      });
    } finally {
      setReporting(false);
    }
  };

  const otherReviews = reviews.filter((r) => r.id !== currentUserId);

  return (
    <div className="px-4 lg:px-6 py-5 bg-slate-50/80 border-t border-slate-100 space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h5 className="text-sm font-black text-[#1E293B]">Reviews{noteTitle ? ` · ${noteTitle}` : ''}</h5>
          <p className="text-[11px] font-semibold text-slate-400">
            Reviews help other students judge how reliable a note is.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-full hover:bg-slate-200/70 flex items-center justify-center text-slate-400 cursor-pointer"
          aria-label="Close reviews"
        >
          <X size={16} />
        </button>
      </div>

      {/* Review form */}
      {isOwnNote ? (
        <p className="text-xs font-semibold text-slate-500 bg-white border border-slate-200 rounded-xl px-3 py-2">
          You uploaded this note, so you can&apos;t review it.
        </p>
      ) : !hasDownloaded ? (
        <p className="text-xs font-semibold text-slate-500 bg-white border border-slate-200 rounded-xl px-3 py-2">
          Download this note first to leave a review. This keeps ratings honest.
        </p>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
          <p className="text-xs font-black text-slate-500 uppercase tracking-wider">
            {myReview ? 'Your review' : 'Rate this note'}
          </p>
          <Stars value={rating} onChange={setRating} />
          <div className="flex flex-wrap gap-1.5">
            {REVIEW_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`px-2.5 py-1 rounded-full border text-[11px] font-bold cursor-pointer transition-colors ${
                  tags.includes(tag)
                    ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                    : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={500}
            rows={2}
            placeholder="Optional: what was good or missing? (max 500 characters)"
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium outline-none focus:border-indigo-500 resize-none"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!canReview || saving || rating < 1}
              onClick={() => void handleSubmit()}
              className="h-9 px-4 bg-[#1E293B] hover:bg-black text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {saving && <Loader2 size={13} className="animate-spin" />}
              {myReview ? 'Update review' : 'Submit review'}
            </button>
            {myReview && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleDelete()}
                className="h-9 px-3 text-xs font-bold text-slate-500 hover:text-rose-600 flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Trash2 size={13} /> Remove
              </button>
            )}
          </div>
        </div>
      )}

      {message && (
        <p className={`text-xs font-bold ${message.type === 'ok' ? 'text-emerald-600' : 'text-rose-600'}`}>
          {message.text}
        </p>
      )}

      {/* Other students' reviews */}
      <div className="space-y-2.5">
        {otherReviews.length === 0 ? (
          <p className="text-xs font-semibold text-slate-400">
            {myReview ? 'No other reviews yet.' : 'No reviews yet. Be the first to review this note.'}
          </p>
        ) : (
          otherReviews.map((r) => (
            <div key={r.id} className="bg-white border border-slate-100 rounded-xl px-3 py-2.5 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-700">{r.reviewerName || 'Student'}</span>
                <Stars value={r.rating} size={13} />
              </div>
              {r.tags && r.tags.length > 0 && (
                <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wide">{r.tags.join(' · ')}</p>
              )}
              {r.comment && <p className="text-xs text-slate-600 font-medium">{r.comment}</p>}
            </div>
          ))
        )}
      </div>

      {/* Report */}
      {!isOwnNote && currentUserId && (
        <div className="pt-1">
          {!showReport ? (
            <button
              type="button"
              onClick={() => setShowReport(true)}
              className="text-[11px] font-bold text-slate-400 hover:text-rose-600 flex items-center gap-1 cursor-pointer"
            >
              <Flag size={12} /> Report this note
            </button>
          ) : (
            <div className="bg-white border border-rose-100 rounded-2xl p-4 space-y-3">
              <p className="text-xs font-black text-rose-600 uppercase tracking-wider">Report this note</p>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:border-rose-400"
              >
                {REPORT_REASONS.map((reason) => (
                  <option key={reason} value={reason}>
                    {reason}
                  </option>
                ))}
              </select>
              <textarea
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                maxLength={300}
                rows={2}
                placeholder="Optional details (max 300 characters)"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium outline-none focus:border-rose-400 resize-none"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={reporting}
                  onClick={() => void handleReport()}
                  className="h-9 px-4 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {reporting && <Loader2 size={13} className="animate-spin" />}
                  Send report
                </button>
                <button
                  type="button"
                  onClick={() => setShowReport(false)}
                  className="h-9 px-3 text-xs font-bold text-slate-500 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
