/**
 * Only allow same-site paths from `?from=`. Anything else ("https://evil.com", "//evil.com",
 * "javascript:…") would let a crafted login link send a signed-in user elsewhere or run script.
 */
export function safeRedirectPath(from: string | null | undefined): string {
  if (!from || !from.startsWith('/')) return '/';
  try {
    const base = 'https://app.invalid';
    const url = new URL(from, base);
    return url.origin === base ? `${url.pathname}${url.search}${url.hash}` : '/';
  } catch {
    return '/';
  }
}
