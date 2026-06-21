'use client';

import { useCallback, useEffect, useState } from 'react';
import { mergeQuickMerchants } from '@/lib/quick-merchants';
import type { QuickAddOverride } from '@/types/quick-add';
import type { QuickMerchant } from '@/lib/quick-merchants';

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

type QuickAddApiData = {
  overrides: QuickAddOverride[];
};

export function useQuickMerchants() {
  const [overrides, setOverrides] = useState<QuickAddOverride[]>([]);
  const [merchants, setMerchants] = useState<QuickMerchant[]>(() => mergeQuickMerchants([]));
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/settings/quick-add', { cache: 'no-store' });
      const json = (await res.json()) as ApiResponse<QuickAddApiData>;
      if (res.ok && json.success) {
        setOverrides(json.data.overrides);
        setMerchants(mergeQuickMerchants(json.data.overrides));
      }
    } catch {
      setMerchants(mergeQuickMerchants([]));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { merchants, overrides, loading, reload: load };
}
