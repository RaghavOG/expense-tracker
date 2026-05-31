/** Legacy/default labels for the logged-in user on splits. */
const SELF_ALIASES = new Set(['you', 'me', 'self']);

export function isSelfAlias(name: string): boolean {
  return SELF_ALIASES.has(name.trim().toLowerCase());
}

/** True when a split row belongs to the signed-in user. */
export function personMatchesSelf(person: string, displayName: string): boolean {
  const personKey = person.trim().toLowerCase();
  const selfKey = displayName.trim().toLowerCase();
  if (!personKey || !selfKey) return false;
  if (personKey === selfKey) return true;
  return isSelfAlias(person);
}

export function getUserSplitShare(
  expense: { splits: Array<{ person: string; amount: number }> },
  displayName: string,
): number {
  return expense.splits.reduce(
    (sum, s) => sum + (personMatchesSelf(s.person, displayName) ? s.amount : 0),
    0,
  );
}

/**
 * Amount to count toward dashboard/charts for the signed-in user.
 * Uses split share when present; otherwise full total when they paid (common for solo expenses).
 */
export function getPersonalSpendAmount(
  expense: {
    totalAmount: number;
    paidBy: string;
    splits: Array<{ person: string; amount: number }>;
  },
  displayName: string,
): number {
  const share = getUserSplitShare(expense, displayName);
  if (share > 0) return share;

  if (!personMatchesSelf(expense.paidBy, displayName)) return 0;

  if (expense.splits.length === 0) return expense.totalAmount;

  const selfHasRow = expense.splits.some((s) => personMatchesSelf(s.person, displayName));
  if (!selfHasRow) return expense.totalAmount;

  if (expense.splits.length === 1 && selfHasRow) {
    return expense.totalAmount;
  }

  return 0;
}

/** Map "You" / "Me" to the account display name before saving. */
export function resolvePersonLabel(name: string, displayName: string): string {
  const trimmed = name.trim();
  if (!trimmed) return trimmed;
  if (displayName.trim() && isSelfAlias(trimmed)) {
    return displayName.trim();
  }
  return trimmed;
}

export function normalizeExpensePeople<T extends { paidBy: string; splits: Array<{ person: string; amount: number }> }>(
  expense: T,
  displayName: string,
): T {
  if (!displayName.trim()) return expense;
  return {
    ...expense,
    paidBy: resolvePersonLabel(expense.paidBy, displayName),
    splits: expense.splits.map((s) => ({
      ...s,
      person: resolvePersonLabel(s.person, displayName),
    })),
  };
}
