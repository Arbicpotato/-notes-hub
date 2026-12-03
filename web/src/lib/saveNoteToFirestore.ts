import { db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { normalizeSubjectKey, normalizeText } from './noteUtils';

export interface NoteExtraMetadata {
  branch?: string;
  semester?: string;
  year?: string;
  university?: string;
  category?: string;
  description?: string;
  fileName?: string;
  fileType?: string;
  fileSize?: number;
  filePath?: string;
  contentHash?: string;
  subjectKey?: string;
  /** Admin uploads publish immediately and are verified; everyone else's uploads start as pending. */
  isAdmin?: boolean;
  uploaderName?: string;
}

/**
 * Saves a note's metadata to Firestore.
 */
export const saveNoteToFirestore = async (
  title: string,
  subject: string,
  url: string,
  userId: string,
  extraMetadata: NoteExtraMetadata = {}
) => {
  try {
    const cleanTitle = normalizeText(title);
    const cleanSubject = normalizeText(subject) || 'General';

    // isAdmin / uploaderName are handled explicitly below, so keep them out of the spread
    const { isAdmin: uploaderIsAdmin = false, uploaderName, ...restMetadata } = extraMetadata;

    const sanitizedExtra = Object.fromEntries(
      Object.entries(restMetadata).filter(([, value]) => value !== undefined && value !== '')
    );

    const noteData = {
      title: cleanTitle,
      subject: cleanSubject,
      subjectKey: extraMetadata.subjectKey || normalizeSubjectKey(cleanSubject),
      url,
      uploadedBy: userId,
      createdAt: serverTimestamp(),
      ...sanitizedExtra,
      branch: extraMetadata.branch?.toLowerCase() || 'general',
      semester: extraMetadata.semester?.toString() || '1',
      year: extraMetadata.year?.toString() || '1',
      views: 0,
      likes: 0,
      downloads: 0,
      qualityScore: 5.0,
      // Moderation workflow: admin uploads go live (verified); student uploads wait for admin approval
      status: uploaderIsAdmin ? 'published' : 'pending',
      uploaderRole: uploaderIsAdmin ? 'admin' : 'student',
      verified: uploaderIsAdmin,
      ratingSum: 0,
      reviewCount: 0,
      reportCount: 0,
      ...(uploaderName ? { uploaderName: uploaderName.slice(0, 100) } : {}),
    };

    const docRef = await addDoc(collection(db, 'notes'), noteData);
    return docRef.id;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Error saving note to Firestore:', message);
    throw error;
  }
};
