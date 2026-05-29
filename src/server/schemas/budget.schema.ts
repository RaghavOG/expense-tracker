import { z } from 'zod';
import { EXPENSE_CATEGORIES } from '@/lib/categories';

export const BudgetUpsertSchema = z.object({
  category: z.union([z.enum(EXPENSE_CATEGORIES), z.literal('all')]),
  limitAmount: z.number().positive(),
  period: z.literal('monthly').optional(),
});

export const BudgetIdSchema = z.object({
  id: z.string().min(1),
});
