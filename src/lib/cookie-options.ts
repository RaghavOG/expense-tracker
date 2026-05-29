/** Cookie options safe for http://localhost in development */
export function sessionCookieOptions(maxAgeSeconds: number) {
  const isDev = process.env.NODE_ENV !== 'production';
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    secure: !isDev,
    maxAge: maxAgeSeconds,
  };
}
