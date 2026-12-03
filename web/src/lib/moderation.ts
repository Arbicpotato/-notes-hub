import { db } from './firebase';
import {
  collection,
  deleteField,
  doc,
  getDocs,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';

/** Publishes a pending/under-review note. `verified` marks it as admin-verified. */
export async function approveNote(noteId: string, adminId: string, verified: boolean): Promise<void> {
  await updateDoc(doc(db, 'notes', noteId), {
    status: 'published',
    verified,
    rejectionReason: deleteField(),
    reviewedBy: adminId,
    reviewedAt: serverTimestamp(),
  });
}

/** Rejects a note with a reason the uploader can see in their library. */
export async function rejectNote(noteId: string, adminId: string, reason: string): Promise<void> {
  const cleanReason = reason.trim().slice(0, 300);
  if (!cleanReason) throw new Error('Please give a short reason so the uploader can fix the note.');
  await updateDoc(doc(db, 'notes', noteId), {
    status: 'rejected',
    verified: false,
    rejectionReason: cleanReason,
    reviewedBy: adminId,
    reviewedAt: serverTimestamp(),
  });
}

/** Hides a published note from students while an admin investigates it. */
export async function holdNoteForReview(noteId: string, adminId: string): Promise<void> {
  await updateDoc(doc(db, 'notes', noteId), {
    status: 'under_review',
    reviewedBy: adminId,
    reviewedAt: serverTimestamp(),
  });
}

export async function setNoteVerified(noteId: string, adminId: string, verified: boolean): Promise<void> {
  await updateDoc(doc(db, 'notes', noteId), {
    verified,
    reviewedBy: adminId,
    reviewedAt: serverTimestamp(),
  });
}

/** Keeps the note and clears its reports (deletes the report documents and resets the counter). */
export async function dismissReports(noteId: string, adminId: string): Promise<void> {
  const reports = await getDocs(collection(db, 'notes', noteId, 'reports'));
  const batch = writeBatch(db);
  reports.docs.forEach((d) => batch.delete(d.ref));
  batch.update(doc(db, 'notes', noteId), {
    reportCount: 0,
    reviewedBy: adminId,
    reviewedAt: serverTimestamp(),
  });
  await batch.commit();
}

export interface NoteReport {
  id: string;
  reason: string;
  details?: string;
}

export async function loadReports(noteId: string): Promise<NoteReport[]> {
  const snap = await getDocs(collection(db, 'notes', noteId, 'reports'));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NoteReport, 'id'>) }));
}
