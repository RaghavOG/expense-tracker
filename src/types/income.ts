import type { IncomeSource } from '@/lib/income-sources';

export type IncomeRecord = {
  id: string;
  amount: number;
  source: IncomeSource;
  note?: string;
  receivedAt: Date;
};
