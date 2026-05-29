'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ThemeSelect } from '@/components/theme/theme-select';
import { useToast } from '@/components/ui/toast';

type MeResponse =
  | { success: true; data: { user: { email: string; displayName: string } } }
  | { success: false; error: string };

export default function SettingsPage() {
  const { show } = useToast();
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void fetch('/api/auth/me')
      .then((r) => r.json())
      .then((json: MeResponse) => {
        if (json.success) {
          setEmail(json.data.user.email);
          setDisplayName(json.data.user.displayName);
        } else {
          show(json.error, 'error');
        }
      })
      .finally(() => setLoading(false));
  }, [show]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: displayName.trim() }),
      });
      const json = (await res.json()) as MeResponse;
      if (!json.success) {
        throw new Error(json.error);
      }
      show('Profile updated', 'success');
      setDisplayName(json.data.user.displayName);
    } catch (e) {
      show(e instanceof Error ? e.message : 'Update failed', 'error');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading…</p>;
  }

  return (
    <main className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">Your profile</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profile</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" value={email} disabled className="bg-muted" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="displayName">Display name</Label>
              <Input
                id="displayName"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Shown on dashboard and used as default &quot;paid by&quot; name
              </p>
            </div>
            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Appearance</CardTitle>
        </CardHeader>
        <CardContent>
          <ThemeSelect />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 text-sm text-muted-foreground space-y-2">
          <p>
            <Link href="/budgets" className="text-primary underline">
              Budgets
            </Link>
          </p>
          <p>
            <a href="/api/health" className="text-primary underline" target="_blank" rel="noreferrer">
              Health check
            </a>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
