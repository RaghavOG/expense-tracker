'use client';

import { useState } from 'react';
import { ExpenseForm } from '@/components/expenses/expense-form';
import { Button } from '@/components/ui/button';

export default function AddExpensePage() {
  const [tab, setTab] = useState<'ai' | 'manual'>('ai');

  return (
    <main className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Add expense</h1>
        <p className="text-sm text-muted-foreground">Type naturally or enter manually</p>
      </header>

      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant={tab === 'ai' ? 'default' : 'outline'}
          onClick={() => setTab('ai')}
        >
          AI
        </Button>
        <Button
          type="button"
          size="sm"
          variant={tab === 'manual' ? 'default' : 'outline'}
          onClick={() => setTab('manual')}
        >
          Manual
        </Button>
      </div>

      <ExpenseForm mode={tab} />
    </main>
  );
}
