import { ExpenseList } from '@/components/expenses/expense-list';
import { PageHeader } from '@/components/layout/page-header';

export default function ExpensesPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Expenses"
        description="Newest added first. Expense date is when it happened."
      />
      <ExpenseList />
    </div>
  );
}
