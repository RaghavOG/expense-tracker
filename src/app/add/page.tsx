'use client';

import { useState } from 'react';
import { ExpenseForm } from '@/components/expenses/expense-form';
import { IncomeForm } from '@/components/income/income-form';
import { IncomeList } from '@/components/income/income-list';
import { Button } from '@/components/ui/button';

export default function AddPage() {
  const [mode, setMode] = useState<'expense' | 'income'>('expense');
  const [expenseTab, setExpenseTab] = useState<'ai' | 'manual'>('ai');

  return (
    <main className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Add</h1>
        <p className="text-sm text-muted-foreground">Record spending or income (₹)</p>
      </header>

      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant={mode === 'expense' ? 'default' : 'outline'}
          onClick={() => setMode('expense')}
        >
          Expense
        </Button>
        <Button
          type="button"
          size="sm"
          variant={mode === 'income' ? 'default' : 'outline'}
          onClick={() => setMode('income')}
        >
          Income
        </Button>
      </div>

      {mode === 'expense' && (
        <>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant={expenseTab === 'ai' ? 'default' : 'outline'}
              onClick={() => setExpenseTab('ai')}
            >
              AI
            </Button>
            <Button
              type="button"
              size="sm"
              variant={expenseTab === 'manual' ? 'default' : 'outline'}
              onClick={() => setExpenseTab('manual')}
            >
              Manual
            </Button>
          </div>
          <ExpenseForm mode={expenseTab} />
        </>
      )}

      {mode === 'income' && (
        <>
          <IncomeForm />
          <IncomeList />
        </>
      )}
    </main>
  );
}
