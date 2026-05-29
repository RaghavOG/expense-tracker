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
  createdAt: Date;
};

export type ExpenseRaw = Omit<ExpenseResolved, 'splits' | 'createdAt'> & {
  createdAt?: Date;
  splits: Array<{
    person: string;
    amount?: number | null;
  }>;
};

export type ExpenseRecord = ExpenseResolved & {
  id: string;
};
