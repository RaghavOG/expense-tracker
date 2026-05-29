import { z } from 'zod';

export const CreateSettlementSchema = z.object({
  fromPerson: z.string().min(1).max(64),
  toPerson: z.string().min(1).max(64),
  amount: z.number().positive(),
  note: z.string().max(200).optional(),
});
