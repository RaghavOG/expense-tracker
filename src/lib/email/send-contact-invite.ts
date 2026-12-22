import { getAppBaseUrl } from '@/lib/env';
import { sendMail } from '@/lib/email/mailer';

export async function sendContactInviteEmail(input: {
  to: string;
  contactName: string;
  inviterName: string;
}): Promise<void> {
  const registerUrl = `${getAppBaseUrl()}/register`;

  await sendMail({
    to: input.to,
    subject: `${input.inviterName} invited you to Expense Tracker`,
    text: [
      `Hi ${input.contactName},`,
      '',
      `${input.inviterName} invited you to Expense Tracker so you can track shared expenses.`,
      '',
      `Create your account: ${registerUrl}`,
      '',
      'If you were not expecting this, you can ignore this email.',
    ].join('\n'),
    html: `
      <p>Hi <strong>${escapeHtml(input.contactName)}</strong>,</p>
      <p><strong>${escapeHtml(input.inviterName)}</strong> invited you to <strong>Expense Tracker</strong> so you can track shared expenses.</p>
      <p><a href="${registerUrl}" style="display:inline-block;padding:10px 16px;background:#0f766e;color:#fff;text-decoration:none;border-radius:8px;">Create your account</a></p>
      <p style="color:#666;font-size:13px;">If you were not expecting this, ignore this email.</p>
    `,
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
