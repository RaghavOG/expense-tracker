'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';
import type { CategorySpendSetting } from '@/types/category-spend';

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

export function CategorySpendSettingsPanel() {
  const router = useRouter();
  const { show } = useToast();
  const [settings, setSettings] = useState<CategorySpendSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/settings/category-spend', { cache: 'no-store' });
      const json = (await res.json()) as ApiResponse<{ settings: CategorySpendSetting[] }>;
      if (!json.success) throw new Error(json.error);
      setSettings(json.data.settings);
    } catch (e) {
      show(e instanceof Error ? e.message : 'Failed to load', 'error');
    } finally {
      setLoading(false);
    }
  }, [show]);

  useEffect(() => {
    void load();
  }, [load]);

  async function persist(next: CategorySpendSetting[]) {
    setSaving(true);
    try {
      const res = await fetch('/api/settings/category-spend', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          settings: next.map((s) => ({
            category: s.category,
            includeInOverall: s.includeInOverall,
          })),
        }),
      });
      const json = (await res.json()) as ApiResponse<{ settings: CategorySpendSetting[] }>;
      if (!json.success) throw new Error(json.error);
      setSettings(json.data.settings);
      router.refresh();
    } catch (e) {
      show(e instanceof Error ? e.message : 'Save failed', 'error');
      await load();
    } finally {
      setSaving(false);
    }
  }

  function toggle(category: CategorySpendSetting['category']) {
    const next = settings.map((s) =>
      s.category === category ? { ...s, includeInOverall: !s.includeInOverall } : s,
    );
    setSettings(next);
    void persist(next);
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading…</p>;
  }

  const excludedCount = settings.filter((s) => !s.includeInOverall).length;

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Toggle a category off to exclude it from overall spend (dashboard totals and charts).
        Changes save automatically. Expenses still appear in your list.
      </p>

      {saving && (
        <p className="text-xs text-muted-foreground" aria-live="polite">
          Saving…
        </p>
      )}

      <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
        {settings.map((s) => (
          <li
            key={s.category}
            className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2"
          >
            <Label
              htmlFor={`cat-${s.category}`}
              className="text-sm font-normal cursor-pointer flex-1"
              onClick={() => !saving && toggle(s.category)}
            >
              {s.label}
              {!s.includeInOverall && (
                <span className="ml-2 text-xs text-muted-foreground">(excluded)</span>
              )}
            </Label>
            <button
              id={`cat-${s.category}`}
              type="button"
              role="switch"
              aria-checked={s.includeInOverall}
              disabled={saving}
              onClick={() => toggle(s.category)}
              className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border transition-colors disabled:opacity-50 ${
                s.includeInOverall
                  ? 'bg-primary border-primary'
                  : 'bg-muted border-border'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  s.includeInOverall ? 'translate-x-5' : 'translate-x-0.5'
                } mt-0.5`}
              />
            </button>
          </li>
        ))}
      </ul>

      {excludedCount > 0 && (
        <p className="text-xs text-muted-foreground">
          {excludedCount} categor{excludedCount === 1 ? 'y' : 'ies'} excluded from overall totals.
        </p>
      )}

      <Button type="button" variant="outline" className="w-full" onClick={() => void load()} disabled={saving}>
        Reload settings
      </Button>
    </div>
  );
}
