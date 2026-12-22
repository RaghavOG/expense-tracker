'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';
import { PageHeader } from '@/components/layout/page-header';
import { CategorySpendSettingsPanel } from '@/components/settings/category-spend-settings';
import { ContactsManager } from '@/components/settings/contacts-manager';
import { MonthlyIncomeSettings } from '@/components/settings/monthly-income-settings';
import { PaymentSettings } from '@/components/settings/payment-settings';
import { QuickAddSettingsPanel } from '@/components/settings/quick-add-settings';
import { ThemeSelect } from '@/components/theme/theme-select';
import { useToast } from '@/components/ui/toast';
import { toSessionUser, type ApiUser } from '@/lib/auth/client-auth';
import { setUser } from '@/store/auth-slice';
import { useAppDispatch } from '@/store/hooks';

type MeUser = ApiUser & {
  userId?: string;
  upiId?: string;
  upiQrDataUrl?: string;
};

type MeResponse =
  | { success: true; data: { user: MeUser } }
  | { success: false; error: string };

type OkResponse = { success: true; data: { changed?: boolean } } | { success: false; error: string };

export default function SettingsPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { show } = useToast();
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [upiQrDataUrl, setUpiQrDataUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    void fetch('/api/auth/me')
      .then((r) => r.json())
      .then((json: MeResponse) => {
        if (json.success) {
          setEmail(json.data.user.email);
          setDisplayName(json.data.user.displayName);
          setUpiId(json.data.user.upiId ?? '');
          setUpiQrDataUrl(json.data.user.upiQrDataUrl ?? '');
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
      dispatch(
        setUser(
          json.data.user.userId
            ? {
                userId: json.data.user.userId,
                email: json.data.user.email,
                displayName: json.data.user.displayName,
              }
            : toSessionUser(json.data.user),
        ),
      );
      show('Profile updated', 'success');
      setDisplayName(json.data.user.displayName);
      router.refresh();
    } catch (e) {
      show(e instanceof Error ? e.message : 'Update failed', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      show('New passwords do not match', 'error');
      return;
    }

    setChangingPassword(true);
    try {
      const res = await fetch('/api/auth/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = (await res.json()) as OkResponse;
      if (!json.success) {
        throw new Error(json.error);
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      show('Password updated', 'success');
    } catch (e) {
      show(e instanceof Error ? e.message : 'Password change failed', 'error');
    } finally {
      setChangingPassword(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading…</p>;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHeader title="Settings" description="Profile, budgets, security, and people." />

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
                Shown as &quot;you&quot; in expense dropdowns
              </p>
            </div>
            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? 'Saving…' : 'Save profile'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Payment (UPI)</CardTitle>
        </CardHeader>
        <CardContent>
          <PaymentSettings initialUpiId={upiId} initialQrDataUrl={upiQrDataUrl} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Monthly income target</CardTitle>
        </CardHeader>
        <CardContent>
          <MonthlyIncomeSettings />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Change password</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="currentPassword">Current password</Label>
              <PasswordInput
                id="currentPassword"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="newPassword">New password</Label>
              <PasswordInput
                id="newPassword"
                autoComplete="new-password"
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="confirmPassword">Confirm new password</Label>
              <PasswordInput
                id="confirmPassword"
                autoComplete="new-password"
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={changingPassword}>
              {changingPassword ? 'Updating…' : 'Update password'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card id="quick-add" className="scroll-mt-20">
        <CardHeader>
          <CardTitle className="text-base">Quick add shortcuts</CardTitle>
        </CardHeader>
        <CardContent>
          <QuickAddSettingsPanel />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Overall spend by category</CardTitle>
        </CardHeader>
        <CardContent>
          <CategorySpendSettingsPanel />
        </CardContent>
      </Card>

      <Card id="people" className="scroll-mt-20">
        <CardHeader>
          <CardTitle className="text-base">People you split with</CardTitle>
        </CardHeader>
        <CardContent>
          <ContactsManager />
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
            <Link href="/budgets" className="font-semibold text-primary">
              Set budgets and spending limits
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
