'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { formatCurrency } from '@/lib/format';
import { personMatchesSelf } from '@/lib/person-match';
import type { ContactRecord } from '@/types/contact';
import type { ExpenseRecord } from '@/types/expense';

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

type Props = {
  expense: ExpenseRecord;
  selfName: string;
  open: boolean;
  onClose: () => void;
};

export function ExpenseNotifyDialog({ expense, selfName, open, onClose }: Props) {
  const { show } = useToast();
  const [contacts, setContacts] = useState<ContactRecord[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  const participants = useMemo(() => {
    return expense.splits.filter((s) => !personMatchesSelf(s.person, selfName));
  }, [expense.splits, selfName]);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    void fetch('/api/contacts')
      .then((r) => r.json())
      .then((json: ApiResponse<{ contacts: ContactRecord[]; selfName?: string }>) => {
        if (!json.success) throw new Error(json.error);
        setContacts(json.data.contacts);
        const withEmail = participants
          .filter((p) =>
            json.data.contacts.some(
              (c) =>
                c.email &&
                c.name.trim().toLowerCase() === p.person.trim().toLowerCase(),
            ),
          )
          .map((p) => p.person);
        setSelected(withEmail);
      })
      .catch((e: unknown) => {
        show(e instanceof Error ? e.message : 'Failed to load contacts', 'error');
      })
      .finally(() => setLoading(false));
  }, [open, participants, show]);

  function emailFor(person: string): string | undefined {
    return contacts.find(
      (c) => c.name.trim().toLowerCase() === person.trim().toLowerCase(),
    )?.email;
  }

  function toggle(person: string) {
    if (!emailFor(person)) return;
    setSelected((prev) =>
      prev.includes(person) ? prev.filter((p) => p !== person) : [...prev, person],
    );
  }

  async function handleSend() {
    if (selected.length === 0) {
      show('Select at least one person with an email', 'error');
      return;
    }
    setSending(true);
    try {
      const res = await fetch(`/api/expenses/${expense.id}/notify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personNames: selected }),
      });
      const json = (await res.json()) as ApiResponse<{
        sent: string[];
        skipped: Array<{ person: string; reason: string }>;
      }>;
      if (!json.success) throw new Error(json.error);

      const sentCount = json.data.sent.length;
      if (sentCount > 0) {
        show(
          `Emailed ${sentCount} ${sentCount === 1 ? 'person' : 'people'}`,
          'success',
        );
      }
      if (json.data.skipped.length > 0 && sentCount === 0) {
        show(json.data.skipped[0]?.reason ?? 'Nothing sent', 'error');
      }
      onClose();
    } catch (e) {
      show(e instanceof Error ? e.message : 'Failed to send', 'error');
    } finally {
      setSending(false);
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-notify-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-border bg-background p-4 shadow-lg space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <h2 id="expense-notify-title" className="font-display text-lg tracking-tight">
            Email about this expense
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            {formatCurrency(expense.totalAmount)}
            {expense.note ? ` · ${expense.note}` : ''} — emails only go when you tap Send.
          </p>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Loading people…</p>
        ) : participants.length === 0 ? (
          <p className="text-sm text-muted-foreground">No other people on this split.</p>
        ) : (
          <ul className="space-y-2 max-h-60 overflow-y-auto">
            {participants.map((p) => {
              const email = emailFor(p.person);
              const checked = selected.includes(p.person);
              return (
                <li key={p.person}>
                  <label
                    className={`flex items-start gap-3 rounded-lg border px-3 py-2 text-sm ${
                      email ? 'border-border cursor-pointer' : 'border-border/60 opacity-60'
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={checked}
                      disabled={!email}
                      onChange={() => toggle(p.person)}
                    />
                    <span className="min-w-0">
                      <span className="font-medium">
                        {p.person} · {formatCurrency(p.amount)}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {email ?? 'No email — add in Settings → Linked people'}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}

        <div className="flex gap-2">
          <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            className="flex-1"
            disabled={sending || selected.length === 0}
            onClick={() => void handleSend()}
          >
            {sending ? 'Sending…' : 'Send email'}
          </Button>
        </div>
      </div>
    </div>
  );
}
