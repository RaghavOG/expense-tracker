import { cookies } from 'next/headers';
import { jsonError } from '@/lib/api-response';
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth/session';
import type { SessionUser } from '@/types/session';

export async function getApiSession(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function requireApiSession(): Promise<SessionUser> {
  const session = await getApiSession();
  if (!session) {
    throw new Error('UNAUTHORIZED');
  }
  return session;
}

export function unauthorizedResponse() {
  return jsonError('Unauthorized', 401);
}
