import { z } from 'zod';
import { jsonError, jsonOk } from '@/lib/api-response';
import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { sendExpenseShareEmail } from '@/lib/email/send-expense-share';
import { formatDate } from '@/lib/format';
import { isEmailConfigured } from '@/lib/env';
import { personMatchesSelf } from '@/lib/person-match';
import { NotifyExpenseSchema } from '@/server/schemas/contact.schema';
import { findContactByName, listContacts } from '@/server/services/contact.service';
import { getExpenseById } from '@/server/services/expense.service';
import { findUserById } from '@/server/services/user.service';

export async function POST(
  request: Request,
  { params }: { params: { id: string } },
) {
  const session = await getApiSession();
  if (!session) {
    return unauthorizedResponse();
  }

  if (!isEmailConfigured()) {
    return jsonError(
      'Email is not configured. Set GMAIL_MAIL_ID and GMAIL_APP_PASSWORD in .env',
      503,
    );
  }

  try {
    const body: unknown = await request.json();
    const { personNames } = NotifyExpenseSchema.parse(body);

    const expense = await getExpenseById(session.userId, params.id);
    if (!expense) {
      return jsonError('Expense not found', 404);
    }

    const sender = await findUserById(session.userId);
    if (!sender) {
      return jsonError('User not found', 404);
    }

    const contacts = await listContacts(session.userId);
    const contactByName = new Map(
      contacts.map((c) => [c.name.trim().toLowerCase(), c] as const),
    );

    const sent: string[] = [];
    const skipped: Array<{ person: string; reason: string }> = [];

    const uniqueNames = [...new Set(personNames.map((n) => n.trim()).filter(Boolean))];

    for (const personName of uniqueNames) {
      if (personMatchesSelf(personName, session.displayName)) {
        skipped.push({ person: personName, reason: 'Cannot email yourself' });
        continue;
      }

      const split = expense.splits.find(
        (s) => s.person.trim().toLowerCase() === personName.trim().toLowerCase(),
      );
      if (!split) {
        skipped.push({ person: personName, reason: 'Not on this expense split' });
        continue;
      }

      let contact = contactByName.get(personName.trim().toLowerCase());
      if (!contact) {
        contact = (await findContactByName(session.userId, personName)) ?? undefined;
      }
      if (!contact?.email) {
        skipped.push({
          person: personName,
          reason: 'No email on file — add one in Settings → Linked people',
        });
        continue;
      }

      const expenseDateLabel = formatDate(expense.expenseDate);

      await sendExpenseShareEmail({
        to: contact.email,
        recipientName: contact.name,
        senderName: sender.displayName,
        amount: split.amount,
        note: expense.note,
        expenseDateLabel,
        upiId: sender.upiId,
        upiQrDataUrl: sender.upiQrDataUrl,
      });
      sent.push(contact.name);
    }

    return jsonOk({ sent, skipped });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonError(err.errors.map((e) => e.message).join('; '), 400);
    }
    const message = err instanceof Error ? err.message : 'Failed to send emails';
    return jsonError(message, 500);
  }
}
