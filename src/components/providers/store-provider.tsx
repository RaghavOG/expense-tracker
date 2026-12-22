'use client';

import { Provider } from 'react-redux';
import { AuthSync } from '@/components/auth/auth-sync';
import { store } from '@/store/store';

/**
 * No PersistGate here: it renders nothing until localStorage is read, which left the
 * server-rendered HTML empty for search engines and blanked the first paint for everyone.
 */
export function StoreProvider({ children }: { children: React.ReactNode }) {
  return (
    <Provider store={store}>
      <AuthSync />
      {children}
    </Provider>
  );
}
