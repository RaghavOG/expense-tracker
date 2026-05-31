import { ExpenseList } from '@/components/expenses/expense-list';
import { PageHeader } from '@/components/layout/page-header';

export default function ExpensesPage() {
  return (
    <div className="space-y-5">
      <PageHeader title="Expenses" description="Search and filter your spending." />
      <ExpenseList />
    </div>
  );
}
