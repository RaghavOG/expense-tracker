import { BarChart3, Home, List, Scale, Settings, Target } from 'lucide-react';

export const NAV_LINKS = [
  { href: '/', label: 'Home', icon: Home, mobile: true },
  { href: '/expenses', label: 'Expenses', icon: List, mobile: true },
  { href: '/charts', label: 'Charts', icon: BarChart3, mobile: false },
  { href: '/balances', label: 'Balances', icon: Scale, mobile: true },
  { href: '/budgets', label: 'Budgets', icon: Target, mobile: false },
  { href: '/settings', label: 'Settings', icon: Settings, mobile: true },
] as const;

export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || (href !== '/' && pathname.startsWith(`${href}/`));
}
