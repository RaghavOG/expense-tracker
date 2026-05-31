import { z } from 'zod';

export const RegisterSchema = z.object({
  email: z.string().email().max(120),
  password: z.string().min(6).max(128),
  displayName: z.string().min(1).max(64),
});

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const UpdateProfileSchema = z.object({
  displayName: z.string().min(1).max(64),
});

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
