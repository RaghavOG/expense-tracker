import { getAppBaseUrl } from '@/lib/env';
import { sendMail } from '@/lib/email/mailer';

export async function sendPasswordResetEmail(to: string, token: string): Promise<void> {
  const resetUrl = `${getAppBaseUrl()}/reset-password?token=${encodeURIComponent(token)}`;

  await sendMail({
    to,
    subject: 'Reset your Expense Tracker password',
    text: [
      'You requested a password reset for Expense Tracker.',
      '',
      `Open this link to choose a new password (valid for 1 hour):`,
      resetUrl,
      '',
      'If you did not request this, you can ignore this email.',
    ].join('\n'),
    html: `
      <p>You requested a password reset for <strong>Expense Tracker</strong>.</p>
      <p><a href="${resetUrl}">Reset your password</a> (link expires in 1 hour).</p>
      <p style="color:#666;font-size:13px;">If you did not request this, ignore this email.</p>
    `,
  });
}
