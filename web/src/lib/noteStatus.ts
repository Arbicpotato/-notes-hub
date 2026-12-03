/**
 * Shared helpers for the note moderation + credibility workflow.
 *
 * Lifecycle:
 *   student upload -> pending -> (admin) published | rejected
 *   admin upload   -> published (verified)
 *   published      -> under_review (admin hold) when reports / low ratings need a second look
 *
 * Notes created before this workflow existed have no `status` field and are treated as published.
 */

export type NoteStatus = 'pending' | 'published' | 'rejected' | 'under_review';

export const REPORT_FLAG_THRESHOLD = 3; // reports before a note is flagged for admin attention
export const LOW_RATING_THRESHOLD = 2.5; // average below this (with enough reviews) flags a note
export const MIN_REVIEWS_FOR_SCORE = 3; // fewer reviews than this shows "New" instead of a score

export interface ModerationFields {
  uploadedBy?: string;
  status?: string;
  verified?: boolean;
  uploaderRole?: string;
  uploaderName?: string;
  ratingSum?: number;
  reviewCount?: number;
  reportCount?: number;
  rejectionReason?: string;
}

const VALID_STATUSES: NoteStatus[] = ['pending', 'published', 'rejected', 'under_review'];

// Accepts any note-like object so callers with their own local note types don't need to match exactly.
const asModerated = (note: object): ModerationFields => note as ModerationFields;

export function getNoteStatus(note: object): NoteStatus {
  const status = asModerated(note).status as NoteStatus | undefined;
  return status && VALID_STATUSES.includes(status) ? status : 'published';
}

/**
 * Students see published notes plus their own uploads (any status). Admins see everything.
 * NOTE: this hides notes in the UI. Firestore read rules still allow any signed-in user to read note documents.
 */
export function isNoteVisible(note: object, userId?: string | null, isAdmin = false): boolean {
  if (isAdmin) return true;
  if (userId && asModerated(note).uploadedBy === userId) return true;
  return getNoteStatus(note) === 'published';
}

export function getAverageRating(note: object): number | null {
  const { ratingSum = 0, reviewCount = 0 } = asModerated(note);
  if (!reviewCount || reviewCount <= 0) return null;
  return ratingSum / reviewCount;
}

export function getReviewCount(note: object): number {
  return asModerated(note).reviewCount || 0;
}

/** True when reports or low ratings mean an admin should take another look at a published note. */
export function needsAttention(note: object): boolean {
  const { reportCount = 0, reviewCount = 0 } = asModerated(note);
  const avg = getAverageRating(note);
  return (
    reportCount >= REPORT_FLAG_THRESHOLD ||
    (reviewCount >= MIN_REVIEWS_FOR_SCORE && avg !== null && avg < LOW_RATING_THRESHOLD)
  );
}

export interface NoteBadge {
  key: 'verified' | 'student' | 'pending' | 'rejected' | 'under_review' | 'flagged';
  label: string;
  className: string;
}

/** Badges shown next to a note title. */
export function getNoteBadges(note: object): NoteBadge[] {
  const n = asModerated(note);
  const status = getNoteStatus(note);
  const badges: NoteBadge[] = [];

  if (status === 'pending') {
    badges.push({ key: 'pending', label: 'Pending approval', className: 'bg-amber-50 text-amber-700 border-amber-200' });
  } else if (status === 'rejected') {
    badges.push({ key: 'rejected', label: 'Rejected', className: 'bg-rose-50 text-rose-700 border-rose-200' });
  } else if (status === 'under_review') {
    badges.push({ key: 'under_review', label: 'Under review', className: 'bg-orange-50 text-orange-700 border-orange-200' });
  }

  if (n.verified) {
    badges.push({ key: 'verified', label: 'Verified', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' });
  } else if (n.uploaderRole === 'student') {
    badges.push({ key: 'student', label: 'Student-contributed', className: 'bg-slate-100 text-slate-600 border-slate-200' });
  }

  if (status === 'published' && needsAttention(note)) {
    badges.push({ key: 'flagged', label: 'Flagged for review', className: 'bg-orange-50 text-orange-700 border-orange-200' });
  }

  return badges;
}

/** Short text like "4.3 (12 reviews)" or "New". */
export function formatRating(note: object): string {
  const count = getReviewCount(note);
  const avg = getAverageRating(note);
  if (avg === null || count < MIN_REVIEWS_FOR_SCORE) {
    return count > 0 ? `New (${count} review${count === 1 ? '' : 's'})` : 'New';
  }
  return `${avg.toFixed(1)} (${count} reviews)`;
}
