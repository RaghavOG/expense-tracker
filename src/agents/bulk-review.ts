import { z } from 'zod';
import { logAgent } from '@/lib/agent-log';
import { getCategoryLabel } from '@/lib/categories';
import { getOpenAIClient, OPENAI_MODEL } from '@/lib/openai';
import type {
  BulkImportAgentItem,
  BulkImportReview,
  BulkImportReviewItem,
} from '@/types/bulk-import';

const ReviewOutputSchema = z.object({
  summary: z.string().min(1).max(600),
  warnings: z.array(z.string().max(300)).max(6),
  tips: z.array(z.string().max(300)).max(4),
  items: z
    .array(
      z.object({
        index: z.number().int().nonnegative(),
        message: z.string().max(200).optional(),
      }),
    )
    .max(100),
});

function extractJson(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start >= 0 && end > start) return trimmed.slice(start, end + 1);
  return trimmed;
}

function buildDeterministicReview(items: BulkImportAgentItem[]): BulkImportReview {
  const newItems = items.filter((i) => i.status === 'new');
  const dupItems = items.filter((i) => i.status === 'duplicate');
  const batchDup = items.filter((i) => i.status === 'batch_duplicate');
  const totalNew = newItems.reduce((s, i) => s + i.preview.totalAmount, 0);

  const warnings: string[] = [];
  if (dupItems.length > 0) {
    warnings.push(
      `${dupItems.length} expense${dupItems.length === 1 ? '' : 's'} may already be in your ledger — skipped by default.`,
    );
  }
  if (batchDup.length > 0) {
    warnings.push(
      `${batchDup.length} duplicate line${batchDup.length === 1 ? '' : 's'} in your paste — review before saving.`,
    );
  }

  const tips: string[] = [];
  if (newItems.length > 5) {
    tips.push('Large batch — double-check dates before saving.');
  }

  const reviewItems: BulkImportReviewItem[] = items.map((item) => ({
    index: item.index,
    status: item.status,
    importRecommended: item.importRecommended,
    message:
      item.status === 'duplicate'
        ? item.duplicateOf?.reason
        : item.status === 'batch_duplicate'
          ? item.batchDuplicateOf?.reason
          : undefined,
  }));

  return {
    summary: `Parsed ${items.length} expenses: ${newItems.length} new (₹${totalNew.toLocaleString('en-IN')}), ${dupItems.length} possible duplicates, ${batchDup.length} repeats in paste.`,
    warnings,
    tips,
    items: reviewItems,
  };
}

export async function reviewBulkImport(
  items: BulkImportAgentItem[],
  context: {
    displayName: string;
    existingChecked: number;
    quickAddApplied: number;
  },
): Promise<BulkImportReview> {
  const fallback = buildDeterministicReview(items);

  try {
    const client = getOpenAIClient();
    const payload = {
      displayName: context.displayName,
      existingChecked: context.existingChecked,
      quickAddApplied: context.quickAddApplied,
      items: items.map((item) => ({
        index: item.index,
        status: item.status,
        amount: item.preview.totalAmount,
        category: getCategoryLabel(item.preview.category),
        note: item.preview.note,
        date: item.preview.expenseDate.toISOString().slice(0, 10),
        duplicateReason: item.duplicateOf?.reason,
        batchDuplicateReason: item.batchDuplicateOf?.reason,
      })),
    };

    const completion = await client.chat.completions.create({
      model: OPENAI_MODEL,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `You review a bulk expense import BEFORE saving. Return ONLY JSON:
{
  "summary": "1-2 sentence overview for the user",
  "warnings": ["actionable warnings about duplicates or odd entries"],
  "tips": ["optional helpful tips"],
  "items": [{ "index": 0, "message": "short per-line note if useful" }]
}

Rules:
- Ground everything in the provided data only
- Highlight duplicates and suspicious entries
- Be concise and friendly
- items.message is optional; only add when helpful`,
        },
        { role: 'user', content: JSON.stringify(payload) },
      ],
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) return fallback;

    const parsed: unknown = JSON.parse(extractJson(content));
    const result = ReviewOutputSchema.safeParse(parsed);
    if (!result.success) {
      logAgent('bulk-review', 'review', false, 'invalid schema');
      return fallback;
    }

    const messageByIndex = new Map(
      result.data.items.map((row) => [row.index, row.message]),
    );

    logAgent('bulk-review', 'review', true, `items=${items.length}`);

    return {
      summary: result.data.summary,
      warnings: result.data.warnings,
      tips: result.data.tips,
      items: items.map((item) => ({
        index: item.index,
        status: item.status,
        importRecommended: item.importRecommended,
        message:
          messageByIndex.get(item.index) ??
          (item.status === 'duplicate'
            ? item.duplicateOf?.reason
            : item.status === 'batch_duplicate'
              ? item.batchDuplicateOf?.reason
              : undefined),
      })),
    };
  } catch (e) {
    logAgent('bulk-review', 'review', false, e instanceof Error ? e.message : 'error');
    return fallback;
  }
}
