function stripQuotes(value: string): string {
  const t = value.trim();
  if (
    (t.startsWith('"') && t.endsWith('"')) ||
    (t.startsWith("'") && t.endsWith("'"))
  ) {
    return t.slice(1, -1).trim();
  }
  return t;
}

function readEnv(key: string): string | undefined {
  const raw = process.env[key];
  if (!raw) return undefined;
  const cleaned = stripQuotes(raw);
  return cleaned.length > 0 ? cleaned : undefined;
}

export function getMongoUri(): string | undefined {
  return (
    readEnv('MONGODB_URI') ??
    readEnv('MONGODB_URL') ??
    readEnv('DATABASE_URL')
  );
}

export function getAuthSecret(): string {
  return (
    readEnv('AUTH_SECRET') ??
    readEnv('NEXTAUTH_SECRET') ??
    'dev-only-change-auth-secret-in-env'
  );
}

export function getAuthEmail(): string {
  const email =
    readEnv('AUTH_EMAIL') ?? readEnv('GMAIL_MAIL_ID') ?? 'admin@local.dev';
  return email.trim().toLowerCase();
}

export function getAuthPassword(): string {
  return readEnv('AUTH_PASSWORD') ?? readEnv('APP_PASSWORD') ?? 'changeme';
}

export function getGmailMailId(): string | undefined {
  return readEnv('GMAIL_MAIL_ID')?.trim().toLowerCase();
}

/** Gmail app passwords are often written with spaces; strip them for SMTP. */
export function getGmailAppPassword(): string | undefined {
  const raw = readEnv('GMAIL_APP_PASSWORD');
  if (!raw) return undefined;
  return raw.replace(/\s/g, '');
}

export function getGmailFrom(): string | undefined {
  return readEnv('GMAIL_FROM');
}

export function getAppBaseUrl(): string {
  const url = readEnv('NEXT_PUBLIC_APP_URL') ?? readEnv('APP_URL') ?? 'http://localhost:3000';
  return url.replace(/\/$/, '');
}

export function isPasswordResetEmailConfigured(): boolean {
  return Boolean(getGmailMailId() && getGmailAppPassword());
}
