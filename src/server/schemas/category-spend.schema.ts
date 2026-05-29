import { z } from 'zod';
import { EXPENSE_CATEGORIES } from '@/lib/categories';

export const UpdateCategorySpendSchema = z.object({
  settings: z
    .array(
      z.object({
        category: z.enum(EXPENSE_CATEGORIES),
        includeInOverall: z.boolean(),
      }),
    )
    .min(1),
});
