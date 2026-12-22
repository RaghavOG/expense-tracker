import { z } from 'zod';
import { EXPENSE_CATEGORIES, normalizeCategory } from '@/lib/categories';

const CategorySchema = z.preprocess(
  (val) => (typeof val === 'string' ? normalizeCategory(val) : val),
  z.enum(EXPENSE_CATEGORIES),
);

const datePreprocess = (arg: unknown) => {
  if (typeof arg === 'string' || arg instanceof Date) return new Date(arg as string);
  return undefined;
};

export const SplitRawSchema = z.object({
  person: z.string().trim().min(1).max(64),
  amount: z.number().nonnegative().optional().nullable(),
});

export const ExpenseRawSchema = z
  .object({
    // Paise are the smallest unit: 33.333 would never match splits rounded to 2 decimals.
    totalAmount: z
      .number()
      .positive()
      .max(1_000_000_000)
      .transform((n) => Math.round(n * 100) / 100)
      .refine((n) => n > 0, { message: 'Amount must be at least ₹0.01' }),
    category: CategorySchema,
    paidBy: z.string().trim().min(1).max(64),
    splits: z.array(SplitRawSchema).min(1).max(50),
    note: z.string().max(500).optional(),
    expenseDate: z.preprocess(datePreprocess, z.date().optional()),
    createdAt: z.preprocess(datePreprocess, z.date().optional()),
  })
  .superRefine((val, ctx) => {
    const definedSum = val.splits.reduce(
      (s, sp) => s + (typeof sp.amount === 'number' ? sp.amount : 0),
      0,
    );
    if (definedSum > val.totalAmount + 1e-8) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Sum of defined split amounts exceeds totalAmount',
      });
    }
  });

export const SplitResolvedSchema = z.object({
  person: z.string().min(1),
  amount: z.number().nonnegative(),
});

export const ExpenseResolvedSchema = z
  .object({
    totalAmount: z.number().positive(),
    category: CategorySchema,
    paidBy: z.string().min(1),
    splits: z.array(SplitResolvedSchema).min(1),
    note: z.string().optional(),
    expenseDate: z.date(),
  })
  .refine(
    (exp) => {
      const sum = exp.splits.reduce((s, sp) => s + sp.amount, 0);
      return Math.abs(sum - exp.totalAmount) < 0.005;
    },
    { message: 'Sum of splits must equal totalAmount' },
  );
