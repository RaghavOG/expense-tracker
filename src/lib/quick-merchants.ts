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
import type { ExpenseCategory } from '@/lib/categories';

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

/** Frequent spend shortcuts — tap to pre-fill category + note. */
export const QUICK_MERCHANTS: QuickMerchant[] = [
  {
    id: 'blinkit',
    name: 'Blinkit',
    category: 'online_food',
    icon: Zap,
    tileClass: 'bg-yellow-400 text-yellow-950',
    tag: 'Groceries',
  },
  {
    id: 'zepto',
    name: 'Zepto',
    category: 'online_food',
    icon: ShoppingCart,
    tileClass: 'bg-violet-600 text-white',
    tag: 'Groceries',
  },
  {
    id: 'swiggy',
    name: 'Swiggy',
    category: 'online_food',
    icon: Utensils,
    tileClass: 'bg-orange-500 text-white',
    tag: 'Food',
  },
  {
    id: 'toing',
    name: 'Toing',
    category: 'online_food',
    icon: Utensils,
    tileClass: 'bg-rose-500 text-white',
    tag: 'Food',
  },
  {
    id: 'subway',
    name: 'Subway',
    category: 'offline_food',
    icon: Sandwich,
    tileClass: 'bg-green-600 text-white',
    tag: 'Food',
  },
  {
    id: 'dominos',
    name: 'Dominos',
    category: 'online_food',
    icon: Pizza,
    tileClass: 'bg-blue-600 text-white',
    tag: 'Food',
  },
  {
    id: 'rapido',
    name: 'Rapido',
    category: 'daily_travel',
    icon: Bike,
    tileClass: 'bg-yellow-500 text-yellow-950',
    tag: 'Ride',
  },
  {
    id: 'uber',
    name: 'Uber',
    category: 'daily_travel',
    icon: Bus,
    tileClass: 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900',
    tag: 'Ride',
  },
  {
    id: 'canteen',
    name: 'Canteen',
    category: 'canteen',
    icon: Coffee,
    tileClass: 'bg-amber-700 text-white',
    tag: 'Food',
  },
  {
    id: 'snacks',
    name: 'Snacks',
    category: 'short_term_daily',
    icon: ShoppingBag,
    tileClass: 'bg-pink-500 text-white',
    tag: 'Daily',
  },
];

export function getQuickMerchant(id: string): QuickMerchant | undefined {
  return QUICK_MERCHANTS.find((m) => m.id === id);
}

export function matchMerchantFromNote(note?: string): QuickMerchant | undefined {
  if (!note?.trim()) return undefined;
  const lower = note.trim().toLowerCase();
  return QUICK_MERCHANTS.find((m) => lower.includes(m.name.toLowerCase()));
}
