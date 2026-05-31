'use client';

import { useState } from 'react';
import { ExpenseForm } from '@/components/expenses/expense-form';
import { IncomeForm } from '@/components/income/income-form';
import { IncomeList } from '@/components/income/income-list';
import { PageHeader } from '@/components/layout/page-header';
import { SegmentTabs } from '@/components/ui/segment-tabs';

export default function AddPage() {
  const [mode, setMode] = useState<'expense' | 'income'>('expense');
  const [expenseTab, setExpenseTab] = useState<'ai' | 'manual'>('ai');

  return (
    <div className="space-y-5">
      <PageHeader title="Add" description="Record spending or income in ₹." />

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
          <SegmentTabs
            options={[
              { value: 'ai', label: 'AI' },
              { value: 'manual', label: 'Manual' },
            ]}
            value={expenseTab}
            onChange={setExpenseTab}
          />
          <ExpenseForm mode={expenseTab} />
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
