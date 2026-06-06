'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ExpenseStepperForm } from '@/components/expenses/expense-stepper-form';
import { QuickMerchantGrid } from '@/components/expenses/quick-merchant-grid';
import { IncomeForm } from '@/components/income/income-form';
import { IncomeList } from '@/components/income/income-list';
import { SegmentTabs } from '@/components/ui/segment-tabs';
import type { QuickMerchant } from '@/lib/quick-merchants';

function AddContent() {
  const searchParams = useSearchParams();
  const quickParam = searchParams.get('quick');
  const modeParam = searchParams.get('mode');
  const [mode, setMode] = useState<'expense' | 'income'>(
    modeParam === 'income' ? 'income' : 'expense',
  );
  const [picked, setPicked] = useState<QuickMerchant | null>(null);

  const merchantId = picked?.id ?? quickParam ?? undefined;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Add</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Log spending in seconds</p>
      </div>

      <SegmentTabs
        options={[
          { value: 'expense', label: 'Expense' },
          { value: 'income', label: 'Income' },
        ]}
        value={mode}
        onChange={setMode}
      />

      {mode === 'expense' && (
        <>
          {!picked && !quickParam && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
                Quick add
              </h2>
              <QuickMerchantGrid
                onSelect={(m) => {
                  setPicked(m);
                }}
              />
            </section>
          )}

          {(picked || quickParam) && (
            <button
              type="button"
              onClick={() => setPicked(null)}
              className="text-sm font-medium text-primary"
            >
              ← Pick different place
            </button>
          )}

          <ExpenseStepperForm
            initialMerchantId={merchantId}
            quickStart={Boolean(merchantId)}
            key={merchantId ?? 'custom'}
          />
        </>
      )}

      {mode === 'income' && (
        <>
          <IncomeForm />
          <IncomeList />
        </>
      )}
    </div>
  );
}

export default function AddPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
      <AddContent />
    </Suspense>
  );
}
