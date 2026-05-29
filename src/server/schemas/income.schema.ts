import { z } from 'zod';
import { INCOME_SOURCES } from '@/lib/income-sources';

export const CreateIncomeSchema = z.object({
  amount: z.number().positive(),
  source: z.enum(INCOME_SOURCES),
  note: z.string().max(200).optional(),
  receivedAt: z.coerce.date().optional(),
});
