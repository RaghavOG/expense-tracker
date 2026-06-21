'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { CategorySelect } from '@/components/expenses/category-select';
import { useToast } from '@/components/ui/toast';
import {
  DEFAULT_QUICK_MERCHANT_DEFINITIONS,
  mergeQuickMerchants,
} from '@/lib/quick-merchants';
import { getCategoryLabel, normalizeCategory, type ExpenseCategory } from '@/lib/categories';
import { cn } from '@/lib/utils';
import type { QuickAddOverride } from '@/types/quick-add';

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

type DefaultMerchant = {
  id: string;
  name: string;
  defaultCategory: ExpenseCategory;
  tag?: string;
};

type QuickAddApiData = {
  overrides: QuickAddOverride[];
  defaults: DefaultMerchant[];
};

function buildOverrideMap(overrides: QuickAddOverride[]): Map<string, QuickAddOverride> {
  return new Map(overrides.map((o) => [o.merchantId, o]));
}

export function QuickAddSettingsPanel() {
  const { show } = useToast();
  const [defaults, setDefaults] = useState<DefaultMerchant[]>([]);
  const [overrides, setOverrides] = useState<QuickAddOverride[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/settings/quick-add', { cache: 'no-store' });
      const json = (await res.json()) as ApiResponse<QuickAddApiData>;
      if (!json.success) throw new Error(json.error);
      setDefaults(json.data.defaults);
      setOverrides(json.data.overrides);
    } catch (e) {
      show(e instanceof Error ? e.message : 'Failed to load', 'error');
      setDefaults(
        DEFAULT_QUICK_MERCHANT_DEFINITIONS.map((d) => ({
          id: d.id,
          name: d.name,
          defaultCategory: d.category,
          tag: d.tag,
        })),
      );
    } finally {
      setLoading(false);
    }
  }, [show]);

  useEffect(() => {
    void load();
  }, [load]);

  function getOverride(merchantId: string): QuickAddOverride {
    return buildOverrideMap(overrides).get(merchantId) ?? { merchantId };
  }

  function patchOverride(merchantId: string, patch: Partial<QuickAddOverride>) {
    const map = buildOverrideMap(overrides);
    const current = map.get(merchantId) ?? { merchantId };
    const next = { ...current, ...patch, merchantId };
    const defaultCat = defaults.find((d) => d.id === merchantId)?.defaultCategory;

    const cleaned: QuickAddOverride = { merchantId };
    if (next.hidden) cleaned.hidden = true;
    if (next.category && next.category !== defaultCat) cleaned.category = next.category;

    if (!cleaned.hidden && !cleaned.category) {
      map.delete(merchantId);
    } else {
      map.set(merchantId, cleaned);
    }

    setOverrides(Array.from(map.values()));
  }

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch('/api/settings/quick-add', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ overrides }),
      });
      const json = (await res.json()) as ApiResponse<QuickAddApiData>;
      if (!json.success) throw new Error(json.error);
      setOverrides(json.data.overrides);
      show('Quick add updated', 'success');
    } catch (e) {
      show(e instanceof Error ? e.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    setOverrides([]);
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading shortcuts…</p>;
  }

  const preview = mergeQuickMerchants(overrides);

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Change the category for each shortcut or hide ones you don&apos;t use.{' '}
        <Link href="/add" className="text-primary underline">
          Add page
        </Link>{' '}
        updates instantly after save.
      </p>

      <div className="space-y-3">
        {(defaults.length ? defaults : DEFAULT_QUICK_MERCHANT_DEFINITIONS.map((d) => ({
          id: d.id,
          name: d.name,
          defaultCategory: d.category,
          tag: d.tag,
        }))).map((def) => {
          const override = getOverride(def.id);
          const effectiveCategory = override.category ?? def.defaultCategory;
          return (
            <div
              key={def.id}
              className="flex flex-col gap-3 rounded-xl border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="font-semibold">{def.name}</p>
                <p className="text-xs text-muted-foreground">
                  Default: {getCategoryLabel(def.defaultCategory)}
                  {def.tag ? ` · ${def.tag}` : ''}
                </p>
              </div>
              <div className={cn('flex flex-col gap-2 sm:flex-row sm:items-center', override.hidden && 'opacity-50 pointer-events-none')}>
                <div className="w-full sm:w-44">
                  <Label className="sr-only">Category for {def.name}</Label>
                  <CategorySelect
                    value={normalizeCategory(effectiveCategory)}
                    onChange={(cat) => patchOverride(def.id, { category: cat })}
                  />
                </div>
                <label className="flex items-center gap-2 text-sm whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={Boolean(override.hidden)}
                    onChange={(e) => patchOverride(def.id, { hidden: e.target.checked })}
                    className="rounded border-border"
                  />
                  Hide
                </label>
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-muted-foreground">
        Showing {preview.length} shortcut{preview.length === 1 ? '' : 's'} on Add
      </p>

      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => void handleSave()} disabled={saving}>
          {saving ? 'Saving…' : 'Save shortcuts'}
        </Button>
        <Button type="button" variant="outline" onClick={handleReset} disabled={saving}>
          Reset to defaults
        </Button>
      </div>
    </div>
  );
}
