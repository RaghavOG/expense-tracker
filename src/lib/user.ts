import { getSessionUser } from '@/lib/auth/server-session';
import { DEFAULT_USER } from '@/lib/constants';

/** Display name for splits/dashboard — from logged-in user */
export async function getCurrentUser(): Promise<string> {
  const session = await getSessionUser();
  return session?.displayName ?? DEFAULT_USER;
}
