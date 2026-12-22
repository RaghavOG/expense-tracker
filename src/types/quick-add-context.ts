import type { QuickSuggestions } from '@/lib/quick-suggestions';
import type { QuickAddOverride } from '@/types/quick-add';

/** Everything the quick-add box needs, loaded in one request. */
export type QuickAddData = QuickSuggestions & {
  selfName: string;
  contacts: string[];
  overrides: QuickAddOverride[];
};
