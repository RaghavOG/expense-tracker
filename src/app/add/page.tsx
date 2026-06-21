'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ExpenseStepperForm } from '@/components/expenses/expense-stepper-form';
import { BulkExpenseForm } from '@/components/expenses/bulk-expense-form';
import { IncomeForm } from '@/components/income/income-form';
import { IncomeList } from '@/components/income/income-list';
import { SegmentTabs } from '@/components/ui/segment-tabs';

function AddContent() {
  const searchParams = useSearchParams();
  const quickParam = searchParams.get('quick');
  const modeParam = searchParams.get('mode');
  const [topMode, setTopMode] = useState<'expense' | 'income'>(
    modeParam === 'income' ? 'income' : 'expense',
  );
  const [entryMode, setEntryMode] = useState<'single' | 'bulk'>(
    searchParams.get('bulk') === '1' ? 'bulk' : 'single',
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Add</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          {entryMode === 'bulk' ? 'Import many expenses at once' : 'Log spending in seconds'}
        </p>
      </div>

      <SegmentTabs
        options={[
          { value: 'expense', label: 'Expense' },
          { value: 'income', label: 'Income' },
        ]}
        value={topMode}
        onChange={setTopMode}
      />

      {topMode === 'expense' && (
        <>
          <SegmentTabs
            options={[
              { value: 'single', label: 'One at a time' },
              { value: 'bulk', label: 'Bulk add' },
            ]}
            value={entryMode}
            onChange={setEntryMode}
          />

          {entryMode === 'single' ? (
            <ExpenseStepperForm
              initialMerchantId={quickParam ?? undefined}
              quickStart={Boolean(quickParam)}
              key={quickParam ?? 'custom'}
            />
          ) : (
            <BulkExpenseForm />
          )}
        </>
      )}

      {topMode === 'income' && (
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
