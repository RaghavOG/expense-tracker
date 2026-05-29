'use client';

import { useEffect, useRef } from 'react';
import { clearUser, setAuthLoading, setUser } from '@/store/auth-slice';
import { useAppDispatch } from '@/store/hooks';
import type { SessionUser } from '@/types/session';

type MeResponse =
  | { success: true; data: { user: SessionUser } }
  | { success: false; error: string };

/** Sync Redux auth with httpOnly session cookie (7-day JWT). */
export function AuthSync() {
  const dispatch = useAppDispatch();
  const synced = useRef(false);

  useEffect(() => {
    if (synced.current) return;
    synced.current = true;

    async function sync() {
      dispatch(setAuthLoading());
      try {
        const res = await fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' });
        const json = (await res.json()) as MeResponse;
        if (json.success) {
          dispatch(setUser(json.data.user));
        } else {
          dispatch(clearUser());
        }
      } catch {
        dispatch(clearUser());
      }
    }

    void sync();
  }, [dispatch]);

  return null;
}
