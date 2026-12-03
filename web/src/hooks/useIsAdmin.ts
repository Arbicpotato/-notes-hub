"use client";

import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

// One lookup per user per page load. Admins are defined by a document at admins/{uid}
// (created manually in the Firebase console; Firestore rules block clients from writing it).
const adminCache = new Map<string, Promise<boolean>>();

function lookupAdmin(uid: string): Promise<boolean> {
  const cached = adminCache.get(uid);
  if (cached) return cached;
  const pending: Promise<boolean> = getDoc(doc(db, 'admins', uid))
    .then((snap) => snap.exists())
    .catch(() => false);
  adminCache.set(uid, pending);
  return pending;
}

export function useIsAdmin(uid?: string | null) {
  const [result, setResult] = useState<{ uid: string; isAdmin: boolean } | null>(null);

  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    lookupAdmin(uid).then((isAdmin) => {
      if (!cancelled) setResult({ uid, isAdmin });
    });
    return () => {
      cancelled = true;
    };
  }, [uid]);

  const resolved = !!uid && result?.uid === uid;
  return {
    isAdmin: resolved ? result!.isAdmin : false,
    checking: !!uid && !resolved,
  };
}
