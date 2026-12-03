import { db } from './firebase';
import {
  collection,
  doc,
  getDoc,
  increment,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';

export const REVIEW_TAGS = ['Accurate', 'Complete', 'Well organised', 'Incomplete', 'Outdated', 'Hard to read'] as const;

export const REPORT_REASONS = [
  'Wrong content',
  'Wrong subject or semester',
  'Unreadable or corrupted',
  'Copyright issue',
  'Spam or inappropriate',
] as const;

export interface NoteReview {
  id: string; // equals the reviewer's uid
  rating: number;
  comment?: string;
  tags?: string[];
  reviewerName?: string;
  createdAt?: { seconds?: number } | null;
  updatedAt?: { seconds?: number } | null;
}

interface Reviewer {
  uid: string;
  displayName?: string | null;
}

/**
 * Creates or edits the caller's review and updates the note's rating totals in ONE batched write.
 * Firestore rules verify the totals match the review, and that the caller downloaded the note first.
 */
export async function submitReview(
  noteId: string,
  reviewer: Reviewer,
  input: { rating: number; comment?: string; tags?: string[] }
): Promise<void> {
  const rating = Math.round(input.rating);
  if (rating < 1 || rating > 5) throw new Error('Please choose a rating from 1 to 5 stars.');

  const noteRef = doc(db, 'notes', noteId);
  const reviewRef = doc(db, 'notes', noteId, 'reviews', reviewer.uid);
  const existing = await getDoc(reviewRef);

  const content: Record<string, unknown> = {
    rating,
    reviewerName: (reviewer.displayName || 'Student').slice(0, 100),
  };
  const comment = input.comment?.trim();
  if (comment) content.comment = comment.slice(0, 500);
  if (input.tags && input.tags.length > 0) content.tags = input.tags.slice(0, 4);

  const batch = writeBatch(db);

  if (existing.exists()) {
    const previousRating = Number(existing.data().rating) || 0;
    // set() with an explicit createdAt would break the "createdAt unchanged" rule, so use update()
    batch.update(reviewRef, {
      ...content,
      comment: comment ? comment.slice(0, 500) : '',
      tags: input.tags?.slice(0, 4) ?? [],
      updatedAt: serverTimestamp(),
    });
    if (rating !== previousRating) {
      batch.update(noteRef, { ratingSum: increment(rating - previousRating) });
    }
  } else {
    batch.set(reviewRef, { ...content, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    batch.update(noteRef, { ratingSum: increment(rating), reviewCount: increment(1) });
  }

  await batch.commit();
}

/** Removes the caller's review and takes it back out of the note's rating totals. */
export async function deleteMyReview(noteId: string, reviewerId: string): Promise<void> {
  const reviewRef = doc(db, 'notes', noteId, 'reviews', reviewerId);
  const existing = await getDoc(reviewRef);
  if (!existing.exists()) return;

  const previousRating = Number(existing.data().rating) || 0;
  const batch = writeBatch(db);
  batch.delete(reviewRef);
  batch.update(doc(db, 'notes', noteId), {
    ratingSum: increment(-previousRating),
    reviewCount: increment(-1),
  });
  await batch.commit();
}

/** Live list of reviews for a note, newest first. */
export function subscribeReviews(noteId: string, onChange: (reviews: NoteReview[]) => void) {
  const q = query(collection(db, 'notes', noteId, 'reviews'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      onChange(snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NoteReview, 'id'>) })));
    },
    (error) => console.error('Error loading reviews:', error)
  );
}

/** Reports a note (one report per user) and bumps the note's report count in the same batch. */
export async function reportNote(
  noteId: string,
  reporterId: string,
  reason: string,
  details?: string
): Promise<void> {
  const reportRef = doc(db, 'notes', noteId, 'reports', reporterId);
  const already = await getDoc(reportRef);
  if (already.exists()) throw new Error('You have already reported this note.');

  const report: Record<string, unknown> = { reason: reason.slice(0, 80), createdAt: serverTimestamp() };
  const trimmed = details?.trim();
  if (trimmed) report.details = trimmed.slice(0, 300);

  const batch = writeBatch(db);
  batch.set(reportRef, report);
  batch.update(doc(db, 'notes', noteId), { reportCount: increment(1) });
  await batch.commit();
}
