import { formatCurrency } from '@/lib/format';

type RankedBarsProps = {
  items: Array<{ key: string; label: string; amount: number; color: string }>;
  total: number;
};

/** Categories by size. Every value is printed, so it doubles as the table view. */
export function RankedBars({ items, total }: RankedBarsProps) {
  const max = Math.max(...items.map((i) => i.amount), 1);
  return (
    <ul className="space-y-3.5">
      {items.map((i) => (
        <li key={i.key}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2 font-medium">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: i.color }}
              />
              <span className="truncate">{i.label}</span>
            </span>
            <span className="shrink-0 tabular-nums">
              <span className="font-bold">{formatCurrency(i.amount)}</span>{' '}
              <span className="text-muted-foreground">
                {total > 0 ? Math.round((i.amount / total) * 100) : 0}%
              </span>
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full"
              style={{ width: `${(i.amount / max) * 100}%`, backgroundColor: i.color }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
