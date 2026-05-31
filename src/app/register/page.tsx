'use client';

import { useState } from 'react';
import Link from 'next/link';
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

export default function RegisterPage() {
  const dispatch = useAppDispatch();
  const { show } = useToast();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    show('Creating account…', 'default');

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          displayName: displayName.trim(),
          email: email.trim(),
          password,
        }),
      });

      const json = (await res.json()) as AuthResponse;
      if (!res.ok || !json.success) {
        show(json.success === false ? json.error : 'Registration failed', 'error');
        return;
      }

      dispatch(setUser(toSessionUser(json.data.user)));
      show(`Welcome, ${json.data.user.displayName}!`, 'success');
      window.location.href = '/';
    } catch {
      show('Network error — is the server running?', 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-[70dvh] flex-col justify-center -mx-4 px-4">
      <div className="mx-auto w-full max-w-sm space-y-8">
        <div className="space-y-2 text-center">
          <p className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
            Get started
          </p>
          <h1 className="font-display text-3xl tracking-tight text-foreground">Create account</h1>
          <p className="text-sm text-muted-foreground">Private expenses for each user</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-sans font-medium">Sign up</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="displayName">Your name</Label>
                <Input
                  id="displayName"
                  placeholder="e.g. Raghav"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                />
              </div>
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
                <Label htmlFor="password">Password</Label>
                <PasswordInput
                  id="password"
                  autoComplete="new-password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <p className="text-xs text-muted-foreground">At least 6 characters</p>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Creating…' : 'Create account'}
              </Button>
            </form>
            <p className="mt-4 text-center text-sm text-muted-foreground">
              Already have an account?{' '}
              <Link href="/login" className="font-medium text-primary">
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
