import { z } from 'zod';

export const MonthlyIncomeTargetSchema = z.object({
  monthlyIncomeTarget: z.number().min(0).max(1_000_000_000),
});
