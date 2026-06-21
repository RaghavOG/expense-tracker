import type { ExpenseRecord, ExpenseResolved } from '@/types/expense';

export type DedupConfidence = 'exact' | 'likely';

export type ExpenseDedupMatch = {
  existingId: string;
  existingNote?: string;
  existingAmount: number;
  existingDate: Date;
  confidence: DedupConfidence;
  reason: string;
};

export type BatchDedupMatch = {
  otherIndex: number;
  reason: string;
};

export type BulkImportItemStatus = 'new' | 'duplicate' | 'batch_duplicate';

export type BulkImportReviewItem = {
  index: number;
  status: BulkImportItemStatus;
  message?: string;
  importRecommended: boolean;
};

export type BulkImportReview = {
  summary: string;
  warnings: string[];
  tips: string[];
  items: BulkImportReviewItem[];
};

export type BulkImportAgentItem = {
  index: number;
  raw: import('@/types/expense').ExpenseRaw;
  preview: ExpenseResolved;
  status: BulkImportItemStatus;
  duplicateOf?: ExpenseDedupMatch;
  batchDuplicateOf?: BatchDedupMatch;
  importRecommended: boolean;
  agentNote?: string;
};

export type BulkImportAgentResult = {
  items: BulkImportAgentItem[];
  review: BulkImportReview;
  stats: {
    parsed: number;
    newCount: number;
    duplicateCount: number;
    batchDuplicateCount: number;
    totalNewAmount: number;
    existingChecked: number;
  };
};
