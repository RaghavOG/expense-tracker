import { parseBulkExpenseText } from '@/agents/bulk-parser';
import { reviewBulkImport } from '@/agents/bulk-review';
import { logAgent } from '@/lib/agent-log';
import {
  dedupeDateRange,
  findBatchDuplicate,
  findDuplicateMatch,
} from '@/lib/expense-dedup';
import { matchMerchantFromNote } from '@/lib/quick-merchants';
import { resolveSplits } from '@/lib/splitResolver';
import { listExpenses } from '@/server/services/expense.service';
import { getQuickAddSettings } from '@/server/services/quick-add.service';
import type {
  BulkImportAgentItem,
  BulkImportAgentResult,
} from '@/types/bulk-import';
import type { ExpenseRaw } from '@/types/expense';

function applyQuickAddCategories(
  raws: ExpenseRaw[],
  overrides: Awaited<ReturnType<typeof getQuickAddSettings>>['overrides'],
): { adjusted: ExpenseRaw[]; appliedCount: number } {
  let appliedCount = 0;
  const adjusted = raws.map((raw) => {
    const merchant = matchMerchantFromNote(raw.note, overrides);
    if (!merchant || merchant.category === raw.category) return raw;
    appliedCount += 1;
    return { ...raw, category: merchant.category };
  });
  return { adjusted, appliedCount };
}

function buildAgentResult(
  displayName: string,
  categoryAdjusted: ExpenseRaw[],
  appliedCount: number,
  existing: Awaited<ReturnType<typeof listExpenses>>,
): Promise<BulkImportAgentResult> {
  const previews = categoryAdjusted.map((raw) => resolveSplits(raw));

  const items: BulkImportAgentItem[] = previews.map((preview, index) => {
    const duplicateOf = findDuplicateMatch(preview, existing);
    const batchDuplicateOf = duplicateOf ? undefined : findBatchDuplicate(index, previews);

    let status: BulkImportAgentItem['status'] = 'new';
    if (duplicateOf) status = 'duplicate';
    else if (batchDuplicateOf) status = 'batch_duplicate';

    return {
      index,
      raw: categoryAdjusted[index],
      preview,
      status,
      duplicateOf: duplicateOf ?? undefined,
      batchDuplicateOf: batchDuplicateOf ?? undefined,
      importRecommended: status === 'new',
    };
  });

  return reviewBulkImport(items, {
    displayName,
    existingChecked: existing.length,
    quickAddApplied: appliedCount,
  }).then((review) => {
    items.forEach((item) => {
      const reviewItem = review.items.find((r) => r.index === item.index);
      if (reviewItem?.message) item.agentNote = reviewItem.message;
    });

    const newItems = items.filter((i) => i.importRecommended);
    const duplicateCount = items.filter((i) => i.status === 'duplicate').length;
    const batchDuplicateCount = items.filter((i) => i.status === 'batch_duplicate').length;

    return {
      items,
      review,
      stats: {
        parsed: items.length,
        newCount: newItems.length,
        duplicateCount,
        batchDuplicateCount,
        totalNewAmount: Math.round(
          newItems.reduce((s, i) => s + i.preview.totalAmount, 0) * 100,
        ) / 100,
        existingChecked: existing.length,
      },
    };
  });
}

/**
 * Agentic bulk import pipeline:
 * Parser → Quick-add hints → Split resolver → Dedup checker → Review agent
 */
export async function orchestrateBulkImport(
  userId: string,
  text: string,
  displayName: string,
): Promise<BulkImportAgentResult> {
  logAgent('bulk-orchestrator', 'start', true, `chars=${text.length}`);

  const raws = await parseBulkExpenseText(text, { defaultPayer: displayName });
  return reviewBulkExpenses(userId, raws, displayName);
}

/** Run dedup + review on already-parsed expenses (e.g. CSV import). */
export async function reviewBulkExpenses(
  userId: string,
  raws: ExpenseRaw[],
  displayName: string,
): Promise<BulkImportAgentResult> {
  const { overrides } = await getQuickAddSettings(userId);
  const { adjusted: categoryAdjusted, appliedCount } = applyQuickAddCategories(raws, overrides);
  const previews = categoryAdjusted.map((raw) => resolveSplits(raw));
  const { from, to } = dedupeDateRange(previews.map((p) => p.expenseDate));
  const existing = await listExpenses(userId, { from, to, limit: 500 });

  const result = await buildAgentResult(
    displayName,
    categoryAdjusted,
    appliedCount,
    existing,
  );

  logAgent(
    'bulk-orchestrator',
    'complete',
    true,
    `new=${result.stats.newCount} dup=${result.stats.duplicateCount}`,
  );

  return result;
}
