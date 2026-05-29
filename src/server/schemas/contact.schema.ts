import { z } from 'zod';

export const CreateContactSchema = z.object({
  name: z.string().min(1).max(64),
});
