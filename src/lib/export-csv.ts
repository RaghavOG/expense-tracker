import { getCategoryLabel } from '@/lib/categories';
import type { ExpenseRecord } from '@/types/expense';

function escapeCsv(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function expensesToCsv(expenses: ExpenseRecord[]): string {
  const header = [
    'id',
    'expenseDate',
    'addedAt',
    'totalAmount',
    'category',
    'paidBy',
    'note',
    'splits',
  ].join(',');

  const rows = expenses.map((e) => {
    const splits = e.splits.map((s) => `${s.person}:${s.amount}`).join('; ');
    return [
      e.id,
      new Date(e.expenseDate).toISOString(),
      new Date(e.addedAt).toISOString(),
      e.totalAmount,
      getCategoryLabel(e.category),
      e.paidBy,
      e.note ?? '',
      splits,
    ]
      .map((v) => escapeCsv(String(v)))
      .join(',');
  });

  return [header, ...rows].join('\n');
}
