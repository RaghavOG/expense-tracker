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
    <header className="mb-4 flex items-center justify-between gap-3 border-b border-hairline pb-3">
      <div className="min-w-0 flex-1">
        <p className="font-display text-xl leading-tight tracking-tight text-foreground truncate">
          {displayName}
        </p>
        <p className="text-xs text-muted-foreground truncate mt-0.5">{email}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <ThemeToggle />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => void handleLogout()}
          aria-label="Log out"
          className="text-muted-foreground"
        >
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
