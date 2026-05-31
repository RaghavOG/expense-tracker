export type Split = {
  person: string;
  amount: number;
};

export type ExpenseResolved = {
  totalAmount: number;
  category: string;
  paidBy: string;
  splits: Split[];
  note?: string;
  /** When the expense occurred (user-selected date). */
  expenseDate: Date;
};

export type ExpenseRaw = Omit<ExpenseResolved, 'splits' | 'expenseDate'> & {
  expenseDate?: Date;
  /** @deprecated Use expenseDate — kept for backward compatibility */
  createdAt?: Date;
  splits: Array<{
    person: string;
    amount?: number | null;
  }>;
};

export type ExpenseRecord = ExpenseResolved & {
  id: string;
  /** When the record was saved in the app (latest added sorts by this). */
  addedAt: Date;
};
