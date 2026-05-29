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
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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
        body: JSON.stringify({ name: trimmed }),
      });
      const json = (await res.json()) as ApiResponse<{ contact: ContactRecord }>;
      if (!json.success) throw new Error(json.error);
      setName('');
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

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        People you split expenses with. They appear in dropdowns when adding expenses.
      </p>

      <form onSubmit={handleAdd} className="flex gap-2">
        <div className="flex-1 grid gap-1">
          <Label htmlFor="contactName" className="sr-only">
            Name
          </Label>
          <Input
            id="contactName"
            placeholder="e.g. Pulkit"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <Button type="submit" disabled={saving || !name.trim()}>
          Add
        </Button>
      </form>

      {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {!loading && contacts.length === 0 && (
        <p className="text-sm text-muted-foreground">No linked people yet. Add roommates or friends above.</p>
      )}
      <ul className="space-y-2">
        {contacts.map((c) => (
          <li
            key={c.id}
            className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
          >
            <span>{c.name}</span>
            <Button type="button" variant="ghost" size="sm" onClick={() => void handleRemove(c.id)}>
              Remove
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
