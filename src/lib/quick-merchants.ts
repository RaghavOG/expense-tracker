import type { LucideIcon } from 'lucide-react';
import {
  Bike,
  Bus,
  Coffee,
  Pizza,
  Sandwich,
  ShoppingBag,
  ShoppingCart,
  Utensils,
  Zap,
} from 'lucide-react';
import { normalizeCategory, type ExpenseCategory } from '@/lib/categories';
import type { QuickAddOverride } from '@/types/quick-add';

export type QuickMerchant = {
  id: string;
  name: string;
  category: ExpenseCategory;
  icon: LucideIcon;
  /** Tailwind bg class for icon tile */
  tileClass: string;
  /** Short label under icon */
  tag?: string;
};

export type QuickMerchantDefinition = Omit<QuickMerchant, 'icon'> & {
  iconId: string;
};

const QUICK_MERCHANT_ICONS: Record<string, LucideIcon> = {
  blinkit: Zap,
  zepto: ShoppingCart,
  swiggy: Utensils,
  toing: Utensils,
  subway: Sandwich,
  dominos: Pizza,
  rapido: Bike,
  uber: Bus,
  canteen: Coffee,
  snacks: ShoppingBag,
};

/** Default quick-add merchants — user overrides applied via mergeQuickMerchants. */
export const DEFAULT_QUICK_MERCHANT_DEFINITIONS: QuickMerchantDefinition[] = [
  {
    id: 'blinkit',
    name: 'Blinkit',
    category: 'online_food',
    iconId: 'blinkit',
    tileClass: 'bg-yellow-400 text-yellow-950',
    tag: 'Groceries',
  },
  {
    id: 'zepto',
    name: 'Zepto',
    category: 'online_food',
    iconId: 'zepto',
    tileClass: 'bg-violet-600 text-white',
    tag: 'Groceries',
  },
  {
    id: 'swiggy',
    name: 'Swiggy',
    category: 'online_food',
    iconId: 'swiggy',
    tileClass: 'bg-orange-500 text-white',
    tag: 'Food',
  },
  {
    id: 'toing',
    name: 'Toing',
    category: 'online_food',
    iconId: 'toing',
    tileClass: 'bg-rose-500 text-white',
    tag: 'Food',
  },
  {
    id: 'subway',
    name: 'Subway',
    category: 'offline_food',
    iconId: 'subway',
    tileClass: 'bg-green-600 text-white',
    tag: 'Food',
  },
  {
    id: 'dominos',
    name: 'Dominos',
    category: 'online_food',
    iconId: 'dominos',
    tileClass: 'bg-blue-600 text-white',
    tag: 'Food',
  },
  {
    id: 'rapido',
    name: 'Rapido',
    category: 'daily_travel',
    iconId: 'rapido',
    tileClass: 'bg-yellow-500 text-yellow-950',
    tag: 'Ride',
  },
  {
    id: 'uber',
    name: 'Uber',
    category: 'daily_travel',
    iconId: 'uber',
    tileClass: 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900',
    tag: 'Ride',
  },
  {
    id: 'canteen',
    name: 'Canteen',
    category: 'canteen',
    iconId: 'canteen',
    tileClass: 'bg-amber-700 text-white',
    tag: 'Food',
  },
  {
    id: 'snacks',
    name: 'Snacks',
    category: 'short_term_daily',
    iconId: 'snacks',
    tileClass: 'bg-pink-500 text-white',
    tag: 'Daily',
  },
];

/** @deprecated Use DEFAULT_QUICK_MERCHANT_DEFINITIONS + mergeQuickMerchants */
export const QUICK_MERCHANTS: QuickMerchant[] = DEFAULT_QUICK_MERCHANT_DEFINITIONS.map(
  definitionToMerchant,
);

function definitionToMerchant(def: QuickMerchantDefinition): QuickMerchant {
  return {
    ...def,
    icon: QUICK_MERCHANT_ICONS[def.iconId] ?? ShoppingBag,
  };
}

export function mergeQuickMerchants(overrides: QuickAddOverride[] = []): QuickMerchant[] {
  const overrideMap = new Map(overrides.map((o) => [o.merchantId, o]));

  return DEFAULT_QUICK_MERCHANT_DEFINITIONS.filter((def) => !overrideMap.get(def.id)?.hidden).map(
    (def) => {
      const override = overrideMap.get(def.id);
      const merchant = definitionToMerchant(def);
      if (override?.category) {
        return { ...merchant, category: normalizeCategory(override.category) };
      }
      return merchant;
    },
  );
}

export function getQuickMerchant(
  id: string,
  overrides: QuickAddOverride[] = [],
): QuickMerchant | undefined {
  return mergeQuickMerchants(overrides).find((m) => m.id === id);
}

export function matchMerchantFromNote(
  note?: string,
  overrides: QuickAddOverride[] = [],
): QuickMerchant | undefined {
  if (!note?.trim()) return undefined;
  const lower = note.trim().toLowerCase();
  return mergeQuickMerchants(overrides).find((m) => lower.includes(m.name.toLowerCase()));
}

export function sanitizeQuickAddOverrides(raw: QuickAddOverride[]): QuickAddOverride[] {
  const validIds = new Set(DEFAULT_QUICK_MERCHANT_DEFINITIONS.map((d) => d.id));
  const seen = new Set<string>();
  const result: QuickAddOverride[] = [];

  for (const item of raw) {
    if (!validIds.has(item.merchantId) || seen.has(item.merchantId)) continue;
    seen.add(item.merchantId);
    result.push({
      merchantId: item.merchantId,
      ...(item.category ? { category: normalizeCategory(item.category) } : {}),
      ...(item.hidden ? { hidden: true } : {}),
    });
  }

  return result;
}
