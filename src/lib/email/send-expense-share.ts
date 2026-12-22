import { sendMail } from '@/lib/email/mailer';
import { buildUpiPayUrl } from '@/lib/upi';

export async function sendExpenseShareEmail(input: {
  to: string;
  recipientName: string;
  senderName: string;
  amount: number;
  note?: string;
  expenseDateLabel?: string;
  upiId?: string;
  upiQrDataUrl?: string;
}): Promise<void> {
  const amountLabel = `₹${input.amount.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;

  const tn = input.note?.trim() || `Expense with ${input.senderName}`;
  const upiUrl =
    input.upiId && input.amount > 0
      ? buildUpiPayUrl({ pa: input.upiId, am: input.amount, tn })
      : undefined;

  const lines = [
    `Hi ${input.recipientName},`,
    '',
    `${input.senderName} shared an expense with you.`,
    `Your share: ${amountLabel}`,
  ];
  if (input.note?.trim()) lines.push(`Note: ${input.note.trim()}`);
  if (input.expenseDateLabel) lines.push(`Date: ${input.expenseDateLabel}`);
  if (upiUrl) {
    lines.push('', `Pay via UPI: ${upiUrl}`);
    if (input.upiId) lines.push(`UPI ID: ${input.upiId}`);
  } else if (input.upiId) {
    lines.push('', `UPI ID: ${input.upiId}`);
  } else {
    lines.push('', `${input.senderName} has not added a UPI ID yet — ask them how to pay.`);
  }

  const qrHtml =
    input.upiQrDataUrl && input.upiQrDataUrl.startsWith('data:image/')
      ? `<p><img src="${input.upiQrDataUrl}" alt="UPI QR" width="200" height="200" style="max-width:200px;border-radius:8px;" /></p>`
      : '';

  const payHtml = upiUrl
    ? `<p><a href="${upiUrl}" style="display:inline-block;padding:10px 16px;background:#0f766e;color:#fff;text-decoration:none;border-radius:8px;">Pay ${escapeHtml(amountLabel)} via UPI</a></p>
       <p style="color:#666;font-size:13px;">Opens Google Pay / PhonePe / Paytm on your phone. Or pay to <strong>${escapeHtml(input.upiId ?? '')}</strong>.</p>`
    : input.upiId
      ? `<p>UPI ID: <strong>${escapeHtml(input.upiId)}</strong></p>`
      : `<p style="color:#666;">${escapeHtml(input.senderName)} has not added a UPI ID yet.</p>`;

  await sendMail({
    to: input.to,
    subject: `${input.senderName}: your share is ${amountLabel}`,
    text: lines.join('\n'),
    html: `
      <p>Hi <strong>${escapeHtml(input.recipientName)}</strong>,</p>
      <p><strong>${escapeHtml(input.senderName)}</strong> shared an expense with you.</p>
      <p style="font-size:20px;font-weight:600;">Your share: ${escapeHtml(amountLabel)}</p>
      ${input.note?.trim() ? `<p>Note: ${escapeHtml(input.note.trim())}</p>` : ''}
      ${input.expenseDateLabel ? `<p>Date: ${escapeHtml(input.expenseDateLabel)}</p>` : ''}
      ${payHtml}
      ${qrHtml}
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
