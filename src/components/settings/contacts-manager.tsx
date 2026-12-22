'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';
import type { ContactRecord } from '@/types/contact';

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

export function ContactsManager() {
  const { show } = useToast();
  const [contacts, setContacts] = useState<ContactRecord[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [invitingId, setInvitingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editEmail, setEditEmail] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/contacts');
      const json = (await res.json()) as ApiResponse<{ contacts: ContactRecord[] }>;
      if (!json.success) throw new Error(json.error);
      setContacts(json.data.contacts);
    } catch (e) {
      show(e instanceof Error ? e.message : 'Failed to load people', 'error');
    } finally {
      setLoading(false);
    }
  }, [show]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    setSaving(true);
    try {
      const res = await fetch('/api/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmed,
          email: email.trim() || null,
        }),
      });
      const json = (await res.json()) as ApiResponse<{ contact: ContactRecord }>;
      if (!json.success) throw new Error(json.error);
      setName('');
      setEmail('');
      show(`Added ${json.data.contact.name}`, 'success');
      await load();
    } catch (e) {
      show(e instanceof Error ? e.message : 'Failed to add', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove(id: string) {
    try {
      const res = await fetch(`/api/contacts?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const json = (await res.json()) as ApiResponse<{ deleted: boolean }>;
      if (!json.success) throw new Error(json.error);
      await load();
      show('Removed', 'default');
    } catch (e) {
      show(e instanceof Error ? e.message : 'Failed to remove', 'error');
    }
  }

  async function handleInvite(id: string) {
    setInvitingId(id);
    try {
      const res = await fetch('/api/contacts/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contactId: id }),
      });
      const json = (await res.json()) as ApiResponse<{ contact: ContactRecord }>;
      if (!json.success) throw new Error(json.error);
      show(`Invite sent to ${json.data.contact.email}`, 'success');
      await load();
    } catch (e) {
      show(e instanceof Error ? e.message : 'Invite failed', 'error');
    } finally {
      setInvitingId(null);
    }
  }

  async function handleSaveEmail(id: string) {
    try {
      const res = await fetch('/api/contacts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, email: editEmail.trim() || null }),
      });
      const json = (await res.json()) as ApiResponse<{ contact: ContactRecord }>;
      if (!json.success) throw new Error(json.error);
      setEditingId(null);
      show('Email updated', 'success');
      await load();
    } catch (e) {
      show(e instanceof Error ? e.message : 'Update failed', 'error');
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        People you split with. Add an email to invite them or notify them about expenses.
      </p>

      <form onSubmit={handleAdd} className="space-y-2">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1 grid gap-1">
            <Label htmlFor="contactName" className="sr-only">
              Name
            </Label>
            <Input
              id="contactName"
              placeholder="e.g. Sam"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="flex-1 grid gap-1">
            <Label htmlFor="contactEmail" className="sr-only">
              Email
            </Label>
            <Input
              id="contactEmail"
              type="email"
              placeholder="email (optional)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={saving || !name.trim()}>
            Add
          </Button>
        </div>
      </form>

      {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {!loading && contacts.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No linked people yet. Add roommates or friends above.
        </p>
      )}
      <ul className="space-y-2">
        {contacts.map((c) => (
          <li
            key={c.id}
            className="rounded-lg border border-border px-3 py-2 text-sm space-y-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium">{c.name}</p>
                {editingId === c.id ? (
                  <div className="mt-1 flex flex-wrap gap-2">
                    <Input
                      type="email"
                      className="h-8 max-w-xs"
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      placeholder="email@example.com"
                    />
                    <Button type="button" size="sm" onClick={() => void handleSaveEmail(c.id)}>
                      Save
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {c.email ?? 'No email'}
                    {c.inviteSentAt
                      ? ` · Invited ${new Date(c.inviteSentAt).toLocaleDateString('en-IN')}`
                      : ''}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-1 shrink-0">
                {editingId !== c.id && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditingId(c.id);
                      setEditEmail(c.email ?? '');
                    }}
                  >
                    Email
                  </Button>
                )}
                {c.email && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={invitingId === c.id}
                    onClick={() => void handleInvite(c.id)}
                  >
                    {invitingId === c.id ? 'Sending…' : 'Invite'}
                  </Button>
                )}
                <Button type="button" variant="ghost" size="sm" onClick={() => void handleRemove(c.id)}>
                  Remove
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
