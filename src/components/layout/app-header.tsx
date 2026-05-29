'use client';

import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { useToast } from '@/components/ui/toast';
import { clearUser } from '@/store/auth-slice';
import { useAppDispatch } from '@/store/hooks';
import { persistor } from '@/store/store';

type AppHeaderProps = {
  email: string;
  displayName: string;
};

export function AppHeader({ email, displayName }: AppHeaderProps) {
  const dispatch = useAppDispatch();
  const { show } = useToast();

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    dispatch(clearUser());
    await persistor.purge();
    show('Logged out', 'default');
    window.location.href = '/login';
  }

  return (
    <header className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-border">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground truncate">{displayName}</p>
        <p className="text-xs text-muted-foreground truncate">{email}</p>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <ThemeToggle />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void handleLogout()}
          className="gap-1"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </Button>
      </div>
    </header>
  );
}
