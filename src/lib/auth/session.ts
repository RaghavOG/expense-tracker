import { SignJWT, jwtVerify } from 'jose';
import { SESSION_MAX_AGE_DAYS } from '@/lib/auth/session-constants';
import { getAuthSecret } from '@/lib/env';
import type { SessionUser } from '@/types/session';

export const SESSION_COOKIE = 'et_session';

function secretKey() {
  return new TextEncoder().encode(getAuthSecret());
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    sub: user.userId,
    email: user.email,
    displayName: user.displayName,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_DAYS}d`)
    .sign(secretKey());
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    const userId = payload.sub;
    const email = payload.email;
    const displayName = payload.displayName;
    if (
      typeof userId !== 'string' ||
      typeof email !== 'string' ||
      typeof displayName !== 'string'
    ) {
      return null;
    }
    return { userId, email, displayName };
  } catch {
    return null;
  }
}
