# Noteshub workflow changes

## New workflow

| Who | Action | Result |
|---|---|---|
| Admin | Uploads (Admin Upload page or Upload button) | Published immediately, marked **Verified** |
| Student | Uploads (Upload button in My Library) | Saved as **Pending**, hidden from other students |
| Admin | Opens **Review Queue** | Approve & verify, approve only, reject (with a reason), hide, or delete |
| Student | Downloads a note | Can now rate (1-5 stars), tag and comment, one review per note |
| Student | Reports a note | One report per user; flagged after 3 reports or an average below 2.5 (3+ reviews) |
| Admin | Sees flagged notes in the queue | Keep (dismiss reports), hide while reviewing, reject or delete |

Notes that already existed have no `status` field and are treated as published, so nothing disappears.

## One-time setup (required)

1. **Make yourself an admin.** In the Firebase console go to Firestore, create the collection `admins`, then add a document whose **ID is your Firebase Auth UID** (any field, e.g. `role: "admin"`). Admins can only be created this way; the app and rules never let a client write this collection.
2. **Deploy the rules:** `firebase deploy --only firestore:rules`
3. No new indexes are needed (only single-field queries are used).

## Files

New: `lib/noteStatus.ts`, `lib/reviews.ts`, `lib/moderation.ts`, `hooks/useIsAdmin.ts`, `components/NoteReviewPanel.tsx`, `app/dashboard/review-queue/page.tsx`

Changed: `firestore.rules`, `lib/saveNoteToFirestore.ts`, `lib/storage.ts`, `lib/noteUtils.ts`, `components/UploadNoteModal.tsx`, `components/SemesterSubjectNotesGrid.tsx`, `components/Sidebar.tsx`, `app/dashboard/admin/page.tsx`, `app/dashboard/library/page.tsx`, `app/dashboard/page.tsx`, `app/dashboard/ai-tools/page.tsx`, `app/dashboard/ai-tools/blueprint/page.tsx`, `app/dashboard/circles/chat/page.tsx`

## Known limits

- Pending notes are hidden in the app, but Firestore read rules still let any signed-in user read note documents, and the Supabase `notes` bucket is public, so anyone with a file URL can open it. Making pending notes truly private needs query filters on `status`, a backfill of old notes and a private bucket.
- Rejected notes cannot be edited and resubmitted; the uploader deletes and re-uploads.
- The review and report rules use batched writes with `getAfter()`. They have not been run against the Firebase emulator, so test them before relying on them.
