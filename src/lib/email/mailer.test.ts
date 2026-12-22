import { afterEach, expect, it, vi } from 'vitest';
import { senderAddress } from '@/lib/email/mailer';

afterEach(() => vi.unstubAllEnvs());

it('always sends as Expense Tracker, whatever GMAIL_FROM says', () => {
  vi.stubEnv('GMAIL_MAIL_ID', 'me@example.com');
  vi.stubEnv('GMAIL_FROM', 'Other Project <me@example.com>');
  expect(senderAddress()).toEqual({ name: 'Expense Tracker', address: 'me@example.com' });
});
