import { z } from 'zod';
import { isValidUpiId, isValidUpiQrDataUrl } from '@/lib/upi';

export const RegisterSchema = z.object({
  email: z.string().email().max(120),
  password: z.string().min(6).max(128),
  displayName: z.string().min(1).max(64),
});

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const UpdateProfileSchema = z
  .object({
    displayName: z.string().min(1).max(64).optional(),
    upiId: z
      .union([z.string().max(120), z.literal(''), z.null()])
      .optional()
      .refine((v) => v == null || v === '' || isValidUpiId(v), {
        message: 'UPI ID must look like name@bank (e.g. you@okaxis)',
      }),
    upiQrDataUrl: z
      .union([z.string().max(280_000), z.literal(''), z.null()])
      .optional()
      .refine((v) => v == null || v === '' || isValidUpiQrDataUrl(v), {
        message: 'QR must be a PNG/JPEG/WebP data URL under 200KB',
      }),
  })
  .refine(
    (data) =>
      data.displayName !== undefined ||
      data.upiId !== undefined ||
      data.upiQrDataUrl !== undefined,
    { message: 'Nothing to update' },
  );

export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6).max(128),
});

export const ForgotPasswordSchema = z.object({
  email: z.string().email().max(120),
});

export const ResetPasswordSchema = z.object({
  token: z.string().min(1),
  newPassword: z.string().min(6).max(128),
});
