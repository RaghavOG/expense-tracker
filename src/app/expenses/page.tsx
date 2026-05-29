import { ExpenseList } from '@/components/expenses/expense-list';

export default function ExpensesPage() {
  return (
    <main className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Expenses</h1>
        <p className="text-sm text-muted-foreground">Filter by category</p>
      </header>
      <ExpenseList />
    </main>
  );
}
