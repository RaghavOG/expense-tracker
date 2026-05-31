import { createHash, randomBytes } from 'node:crypto';

const RESET_TOKEN_BYTES = 32;
const RESET_TTL_MS = 60 * 60 * 1000;

export function createPasswordResetToken(): { token: string; tokenHash: string; expiresAt: Date } {
  const token = randomBytes(RESET_TOKEN_BYTES).toString('base64url');
  const tokenHash = hashPasswordResetToken(token);
  const expiresAt = new Date(Date.now() + RESET_TTL_MS);
  return { token, tokenHash, expiresAt };
}

export function hashPasswordResetToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
