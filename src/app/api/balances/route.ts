import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { jsonError, jsonOk } from '@/lib/api-response';
import { computeNetBalances, computePairwiseDebts } from '@/lib/ledgerEngine';
import { getAllResolvedForUser } from '@/server/services/expense.service';

export async function GET() {
  try {
    const session = await getApiSession();
    if (!session) return unauthorizedResponse();

    const perspective = session.displayName;
    const expenses = await getAllResolvedForUser(session.userId);
    const balances = computeNetBalances(expenses);
    const debts = computePairwiseDebts(balances);

    const owesYou = debts
      .filter((d) => d.to === perspective)
      .map((d) => ({ person: d.from, amount: d.amount }));

    const youOwe = debts
      .filter((d) => d.from === perspective)
      .map((d) => ({ person: d.to, amount: d.amount }));

    return jsonOk({
      perspective,
      netBalances: balances,
      owesYou,
      youOwe,
      settlements: debts,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to compute balances';
    return jsonError(message, 500);
  }
}
