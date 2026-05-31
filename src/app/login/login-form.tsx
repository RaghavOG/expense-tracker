'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';
import { useToast } from '@/components/ui/toast';
import { toSessionUser, type ApiUser } from '@/lib/auth/client-auth';
import { setUser } from '@/store/auth-slice';
import { useAppDispatch } from '@/store/hooks';

type AuthResponse =
  | { success: true; data: { user: ApiUser } }
  | { success: false; error: string };

export function LoginForm() {
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const { show } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    show('Signing in…', 'default');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const json = (await res.json()) as AuthResponse;
      if (!res.ok || !json.success) {
        show(json.success === false ? json.error : 'Login failed', 'error');
        return;
      }

      dispatch(setUser(toSessionUser(json.data.user)));
      show(`Welcome, ${json.data.user.displayName}`, 'success');
      const from = searchParams.get('from') || '/';
      window.location.href = from;
    } catch {
      show('Network error — is the server running?', 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-sm space-y-8">
      <div className="space-y-2 text-center">
        <p className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
          Expense tracker
        </p>
        <h1 className="font-display text-3xl tracking-tight text-foreground">Sign in</h1>
        <p className="text-sm text-muted-foreground">Track splits and spending in ₹</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-sans font-medium">Your account</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <Link href="/forgot-password" className="text-xs font-medium text-primary">
                  Forgot password?
                </Link>
              </div>
              <PasswordInput
                id="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            No account?{' '}
            <Link href="/register" className="font-medium text-primary">
              Create one
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
