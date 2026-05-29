import { jsonOk } from '@/lib/api-response';
import { sessionCookieOptions } from '@/lib/cookie-options';
import { SESSION_COOKIE } from '@/lib/auth/session';

export async function POST() {
  const response = jsonOk({ loggedOut: true });
  response.cookies.set(SESSION_COOKIE, '', sessionCookieOptions(0));
  return response;
}
