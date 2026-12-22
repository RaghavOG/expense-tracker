import { z } from 'zod';

const optionalEmail = z
  .union([z.string().email().max(120), z.literal(''), z.null()])
  .optional();

export const CreateContactSchema = z.object({
  name: z.string().min(1).max(64),
  email: optionalEmail,
});

export const UpdateContactSchema = z.object({
  id: z.string().min(1),
  email: optionalEmail,
});

export const InviteContactSchema = z.object({
  contactId: z.string().min(1),
});

export const NotifyExpenseSchema = z.object({
  personNames: z.array(z.string().min(1).max(64)).min(1).max(20),
});
