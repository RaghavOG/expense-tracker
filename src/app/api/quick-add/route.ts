import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { jsonError, jsonOk } from '@/lib/api-response';
import { buildQuickSuggestions } from '@/lib/quick-suggestions';
import { listContacts } from '@/server/services/contact.service';
import { listExpenses } from '@/server/services/expense.service';
import { getQuickAddSettings } from '@/server/services/quick-add.service';
import type { QuickAddData } from '@/types/quick-add-context';

/** Suggestions, people and shortcut settings for the quick-add box, in one round trip. */
export async function GET() {
  try {
    const session = await getApiSession();
    if (!session) return unauthorizedResponse();

    const [expenses, contacts, settings] = await Promise.all([
      listExpenses(session.userId, { limit: 300 }),
      listContacts(session.userId),
      getQuickAddSettings(session.userId),
    ]);

    const data: QuickAddData = {
      ...buildQuickSuggestions(expenses, session.displayName),
      selfName: session.displayName,
      contacts: contacts.map((c) => c.name),
      overrides: settings.overrides,
    };
    return jsonOk(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load quick add';
    return jsonError(message, 500);
  }
}
