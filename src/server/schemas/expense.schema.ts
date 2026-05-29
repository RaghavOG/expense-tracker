import { z } from 'zod';
import { EXPENSE_CATEGORIES, normalizeCategory } from '@/lib/categories';

const CategorySchema = z.preprocess(
  (val) => (typeof val === 'string' ? normalizeCategory(val) : val),
  z.enum(EXPENSE_CATEGORIES),
);

export const SplitRawSchema = z.object({
  person: z.string().min(1),
  amount: z.number().nonnegative().optional().nullable(),
});

export const ExpenseRawSchema = z.object({
  totalAmount: z.number().positive(),
  category: CategorySchema,
  paidBy: z.string().min(1),
  splits: z.array(SplitRawSchema).min(1),
  note: z.string().optional(),
  createdAt: z.preprocess((arg) => {
    if (typeof arg === 'string' || arg instanceof Date) return new Date(arg as string);
    return undefined;
  }, z.date().optional()),
}).superRefine((val, ctx) => {
  const definedSum = val.splits.reduce((s, sp) => s + (typeof sp.amount === 'number' ? sp.amount : 0), 0);
  if (definedSum > val.totalAmount + 1e-8) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Sum of defined split amounts exceeds totalAmount' });
  }
});

export const SplitResolvedSchema = z.object({
  person: z.string().min(1),
  amount: z.number().nonnegative(),
});

export const ExpenseResolvedSchema = z.object({
  totalAmount: z.number().positive(),
  category: CategorySchema,
  paidBy: z.string().min(1),
  splits: z.array(SplitResolvedSchema).min(1),
  note: z.string().optional(),
  createdAt: z.date(),
}).refine((exp) => {
  const sum = exp.splits.reduce((s, sp) => s + sp.amount, 0);
  // compare with cents tolerance
  return Math.abs(sum - exp.totalAmount) < 0.005;
}, { message: 'Sum of splits must equal totalAmount' });
