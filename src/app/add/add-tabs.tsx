'use client';

import { useEffect, useState } from 'react';
import { BulkExpenseForm } from '@/components/expenses/bulk-expense-form';
import { ExpenseForm } from '@/components/expenses/expense-form';
import { IncomeForm } from '@/components/income/income-form';
import { IncomeList } from '@/components/income/income-list';
import { QuickAddBox } from '@/components/quick-add/quick-add-box';
import { SegmentTabs } from '@/components/ui/segment-tabs';

export type AddMode = 'quick' | 'detail' | 'bulk' | 'income';

type AddTabsProps = { initialMode: AddMode; merchantId?: string; selfName: string };

export function AddTabs({ initialMode, merchantId, selfName }: AddTabsProps) {
  const [mode, setMode] = useState<AddMode>(initialMode);
  // Following a link to another mode keeps this component mounted.
  useEffect(() => setMode(initialMode), [initialMode]);

  return (
    <>
      <SegmentTabs
        options={[
          { value: 'quick', label: 'Quick' },
          { value: 'detail', label: 'Full form' },
          { value: 'bulk', label: 'Bulk' },
          { value: 'income', label: 'Income' },
        ]}
        value={mode}
        onChange={setMode}
      />
      {mode === 'quick' && <QuickAddBox autoFocus initialMerchantId={merchantId} />}
      {mode === 'detail' && <ExpenseForm selfName={selfName} />}
      {mode === 'bulk' && <BulkExpenseForm />}
      {mode === 'income' && (
        <div className="space-y-5">
          <IncomeForm />
          <IncomeList />
        </div>
      )}
    </>
  );
}
