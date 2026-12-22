'use client';

import { useCallback } from 'react';
import { useToast } from '@/components/ui/toast';
import { clearUser } from '@/store/auth-slice';
import { useAppDispatch } from '@/store/hooks';
import { persistor } from '@/store/store';

export function useLogout(): () => void {
  const dispatch = useAppDispatch();
  const { show } = useToast();

  return useCallback(() => {
    void (async () => {
      try {
        const res = await fetch('/api/auth/logout', { method: 'POST' });
        if (!res.ok) throw new Error();
      } catch {
        // The cookie is still set, so don't pretend the user is logged out.
        show('Could not log out. Check your connection.', 'error');
        return;
      }
      dispatch(clearUser());
      await persistor.purge();
      window.location.href = '/login';
    })();
  }, [dispatch, show]);
}
