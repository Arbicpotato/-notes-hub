"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Flag,
  Loader2,
  PauseCircle,
  ShieldCheck,
  Star,
  Trash2,
  XCircle,
} from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import { useAuth } from '@/hooks/useAuth';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { useMounted } from '@/hooks/useMounted';
import { db } from '@/lib/firebase';
import {
  approveNote,
  dismissReports,
  holdNoteForReview,
  loadReports,
  NoteReport,
  rejectNote,
} from '@/lib/moderation';
import { deleteNoteCompletely } from '@/lib/storage';
import { formatRating, getNoteBadges, getNoteStatus, needsAttention } from '@/lib/noteStatus';
import { formatFileSize, GroupableNote, openSafeExternalUrl } from '@/lib/noteUtils';

interface QueueNote extends GroupableNote {
  id: string;
  title: string;
}

type Tab = 'pending' | 'flagged';

const formatDate = (value: GroupableNote['createdAt']): string => {
  if (!value || typeof value === 'string' || !value.seconds) return '';
  return new Date(value.seconds * 1000).toLocaleDateString();
};

export default function ReviewQueuePage() {
  const { user, loading } = useAuth();
  const { isAdmin, checking } = useIsAdmin(user?.uid);
  const router = useRouter();
  const mounted = useMounted();

  const [notes, setNotes] = useState<QueueNote[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(true);
  const [tab, setTab] = useState<Tab>('pending');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [reportsById, setReportsById] = useState<Record<string, NoteReport[]>>({});

  useEffect(() => {
    if (mounted && !loading && !user) router.push('/auth');
  }, [mounted, loading, user, router]);

  useEffect(() => {
    if (!user || !isAdmin) return;
    const q = query(collection(db, 'notes'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setNotes(snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<QueueNote, 'id'>) })));
        setLoadingNotes(false);
      },
      (err) => {
        console.error('Error loading review queue:', err);
        setLoadingNotes(false);
      }
    );
    return () => unsubscribe();
  }, [user, isAdmin]);

  const pendingNotes = useMemo(() => notes.filter((n) => getNoteStatus(n) === 'pending'), [notes]);
  const flaggedNotes = useMemo(
    () =>
      notes.filter((n) => {
        const status = getNoteStatus(n);
        return status === 'under_review' || (status === 'published' && needsAttention(n));
      }),
    [notes]
  );

  const list = tab === 'pending' ? pendingNotes : flaggedNotes;

  const run = async (noteId: string, action: () => Promise<void>) => {
    setBusyId(noteId);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That action failed. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  const toggleReports = async (noteId: string) => {
    if (reportsById[noteId]) {
      setReportsById((prev) => {
        const next = { ...prev };
        delete next[noteId];
        return next;
      });
      return;
    }
    await run(noteId, async () => {
      const reports = await loadReports(noteId);
      setReportsById((prev) => ({ ...prev, [noteId]: reports }));
    });
  };

  const handleDelete = async (note: QueueNote) => {
    if (!window.confirm(`Permanently delete "${note.title}"? This cannot be undone.`)) return;
    await run(note.id, () => deleteNoteCompletely(note.id, note.filePath));
  };

  if (!mounted || loading || !user || checking) {
    return (
      <div className="min-h-screen bg-[#F9FAFB] flex items-center justify-center">
        <Loader2 className="animate-spin text-[#1E293B]" size={40} />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex">
        <Sidebar />
        <main className="flex-1 lg:ml-64 p-4 pt-16 lg:pt-10 lg:p-10 flex items-center justify-center">
          <div className="max-w-md bg-white rounded-3xl border border-slate-100 shadow-sm p-8 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <ShieldCheck size={26} />
            </div>
            <h1 className="text-xl font-black text-[#1E293B]">Admins only</h1>
            <p className="text-sm text-slate-500 font-medium">The review queue is only available to admins.</p>
            <button
              type="button"
              onClick={() => router.push('/dashboard')}
              className="px-5 py-2.5 bg-[#1E293B] hover:bg-black text-white rounded-xl text-xs font-bold cursor-pointer"
            >
              Back to dashboard
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      <Sidebar />
      <main className="flex-1 lg:ml-64 p-4 pt-16 lg:pt-10 lg:p-10 flex flex-col gap-6">
        <header className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-8 rounded-3xl text-white shadow-xl space-y-2">
          <span className="px-3 py-1 bg-indigo-500/20 text-indigo-300 text-[10px] font-black uppercase rounded-full tracking-widest inline-flex items-center gap-1.5">
            <ClipboardCheck size={12} /> Admin Review Queue
          </span>
          <h1 className="text-3xl font-black">Review &amp; Verify Notes</h1>
          <p className="text-slate-300 text-sm max-w-2xl">
            Approve student uploads before they go live, and take another look at notes that students have reported or rated poorly.
          </p>
        </header>

        <div className="flex items-center gap-2">
          {(
            [
              { id: 'pending', label: 'Pending approval', count: pendingNotes.length },
              { id: 'flagged', label: 'Flagged & on hold', count: flaggedNotes.length },
            ] as { id: Tab; label: string; count: number }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
                tab === t.id ? 'bg-[#1E293B] text-white shadow-md' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t.label}
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${tab === t.id ? 'bg-white/20' : 'bg-slate-100'}`}>
                {t.count}
              </span>
            </button>
          ))}
        </div>

        {error && (
          <div className="px-4 py-3 bg-rose-50 border border-rose-100 rounded-2xl text-xs font-bold text-rose-700 flex items-center gap-2">
            <AlertTriangle size={14} /> {error}
          </div>
        )}

        {loadingNotes ? (
          <div className="flex justify-center py-16 bg-white rounded-3xl border border-slate-100">
            <Loader2 className="animate-spin text-slate-300" size={32} />
          </div>
        ) : list.length === 0 ? (
          <div className="py-16 text-center flex flex-col items-center gap-3 border-2 border-dashed border-slate-200 rounded-3xl bg-white">
            <CheckCircle2 size={32} className="text-emerald-400" />
            <p className="text-sm font-bold text-slate-500">
              {tab === 'pending' ? 'Nothing is waiting for approval.' : 'No flagged notes right now.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {list.map((note) => {
              const busy = busyId === note.id;
              const status = getNoteStatus(note);
              const reports = reportsById[note.id];
              return (
                <article key={note.id} className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 lg:p-6 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 bg-slate-100 text-slate-500 rounded-xl flex items-center justify-center shrink-0">
                        <FileText size={20} />
                      </div>
                      <div className="min-w-0 space-y-1.5">
                        <h3 className="text-sm font-black text-[#1E293B]">{note.title}</h3>
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">
                          {note.subject || 'General'} · Sem {note.semester || '1'} · {note.branch?.toUpperCase() || 'ALL'}
                          {note.category ? ` · ${note.category}` : ''}
                        </p>
                        <p className="text-[11px] font-semibold text-slate-500">
                          Uploaded by {note.uploaderName || 'a student'}
                          {formatDate(note.createdAt) ? ` on ${formatDate(note.createdAt)}` : ''}
                          {note.fileSize ? ` · ${formatFileSize(note.fileSize)}` : ''}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {getNoteBadges(note).map((badge) => (
                            <span
                              key={badge.key}
                              className={`px-2 py-0.5 rounded-full border text-[10px] font-black uppercase tracking-wide ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-[11px] font-bold text-slate-500 shrink-0">
                      <span className="inline-flex items-center gap-1 text-amber-600" title="Average rating">
                        <Star size={13} className="fill-amber-400 text-amber-400" />
                        {formatRating(note)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-rose-600" title="Reports">
                        <Flag size={13} /> {note.reportCount || 0}
                      </span>
                    </div>
                  </div>

                  {rejectingId === note.id ? (
                    <div className="space-y-2">
                      <textarea
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        maxLength={300}
                        rows={2}
                        placeholder="Reason shown to the uploader (for example: wrong subject, unreadable scan, copied from a textbook)"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium outline-none focus:border-rose-400 resize-none"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busy || !rejectReason.trim()}
                          onClick={() =>
                            void run(note.id, async () => {
                              await rejectNote(note.id, user.uid, rejectReason);
                              setRejectingId(null);
                              setRejectReason('');
                            })
                          }
                          className="h-9 px-4 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          {busy && <Loader2 size={13} className="animate-spin" />} Confirm reject
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectingId(null);
                            setRejectReason('');
                          }}
                          className="h-9 px-3 text-xs font-bold text-slate-500 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openSafeExternalUrl(note.url)}
                        className="h-9 px-3.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <ExternalLink size={13} /> Preview file
                      </button>

                      {status !== 'published' && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void run(note.id, () => approveNote(note.id, user.uid, true))}
                            className="h-9 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <BadgeCheck size={13} /> Approve &amp; verify
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void run(note.id, () => approveNote(note.id, user.uid, false))}
                            className="h-9 px-3.5 bg-[#1E293B] hover:bg-black text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <CheckCircle2 size={13} /> Approve only
                          </button>
                        </>
                      )}

                      {status === 'published' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void run(note.id, () => holdNoteForReview(note.id, user.uid))}
                          className="h-9 px-3.5 bg-orange-50 hover:bg-orange-100 text-orange-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <PauseCircle size={13} /> Hide while reviewing
                        </button>
                      )}

                      {(note.reportCount || 0) > 0 && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void toggleReports(note.id)}
                            className="h-9 px-3.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <Flag size={13} /> {reports ? 'Hide reports' : 'View reports'}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void run(note.id, () => dismissReports(note.id, user.uid))}
                            className="h-9 px-3.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <CheckCircle2 size={13} /> Dismiss reports
                          </button>
                        </>
                      )}

                      {status !== 'rejected' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setRejectingId(note.id)}
                          className="h-9 px-3.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <XCircle size={13} /> Reject
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleDelete(note)}
                        className="h-9 w-9 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl flex items-center justify-center cursor-pointer disabled:opacity-50"
                        title="Delete note permanently"
                      >
                        <Trash2 size={15} />
                      </button>
                      {busy && <Loader2 size={15} className="animate-spin text-slate-400" />}
                    </div>
                  )}

                  {reports && (
                    <div className="space-y-2 bg-slate-50 rounded-2xl p-4">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Reports</p>
                      {reports.length === 0 ? (
                        <p className="text-xs font-semibold text-slate-400">No report details found.</p>
                      ) : (
                        reports.map((r) => (
                          <p key={r.id} className="text-xs font-medium text-slate-600">
                            <span className="font-black text-rose-600">{r.reason}</span>
                            {r.details ? `: ${r.details}` : ''}
                          </p>
                        ))
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
