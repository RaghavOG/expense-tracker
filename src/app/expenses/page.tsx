import { ExpenseList } from '@/components/expenses/expense-list';
import { PageHeader } from '@/components/layout/page-header';

export default function ExpensesPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Expenses"
        description="Browse all expenses or group by category. Filter and search anytime."
      />
      <ExpenseList />
    </div>
  );
}
