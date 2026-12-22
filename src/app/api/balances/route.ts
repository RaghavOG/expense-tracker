import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { jsonError, jsonOk } from '@/lib/api-response';
import {
  applySettlementsToBalances,
  computeNetBalances,
  computePairwiseDebts,
} from '@/lib/ledgerEngine';
import { personMatchesSelf } from '@/lib/person-match';
import { getAllResolvedForUser } from '@/server/services/expense.service';
import { listSettlements } from '@/server/services/settlement.service';

export async function GET() {
  try {
    const session = await getApiSession();
    if (!session) return unauthorizedResponse();

    const perspective = session.displayName;
    const expenses = await getAllResolvedForUser(session.userId);
    const settlements = await listSettlements(session.userId, 0);

    let balances = computeNetBalances(expenses);
    balances = applySettlementsToBalances(
      balances,
      settlements.map((s) => ({
        fromPerson: s.fromPerson,
        toPerson: s.toPerson,
        amount: s.amount,
      })),
    );

    const debts = computePairwiseDebts(balances);

    const owesYou = debts
      .filter((d) => personMatchesSelf(d.to, perspective))
      .map((d) => ({ person: d.from, amount: d.amount }));

    const youOwe = debts
      .filter((d) => personMatchesSelf(d.from, perspective))
      .map((d) => ({ person: d.to, amount: d.amount }));

    return jsonOk({
      perspective,
      netBalances: balances,
      owesYou,
      youOwe,
      settlements: debts,
      recentSettlements: settlements.slice(0, 20),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to compute balances';
    return jsonError(message, 500);
  }
}
