import { redirect } from 'next/navigation';

// Saved notes now live in My Library; keep old links working.
export default function SavedNotesPage() {
  redirect('/dashboard/library?tab=saved');
}
