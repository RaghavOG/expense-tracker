'use client';

import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RankedBars } from '@/components/charts/ranked-bars';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SegmentTabs } from '@/components/ui/segment-tabs';
import { useToast } from '@/components/ui/toast';
import { formatCurrency } from '@/lib/format';
import type { ChartPayload } from '@/types/chart';

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

type Period = '7' | '14' | '30' | '90';
const PERIODS: Array<{ value: Period; label: string }> = [
  { value: '7', label: '7d' },
  { value: '14', label: '14d' },
  { value: '30', label: '30d' },
  { value: '90', label: '90d' },
];

const compactRupees = new Intl.NumberFormat('en-IN', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

function DayTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-card px-3 py-2 text-sm shadow-lift">
      <p className="text-muted-foreground">{label}</p>
      <p className="font-bold tabular-nums">{formatCurrency(payload[0].value)}</p>
    </div>
  );
}

export function SpendingGraphs({ initialData }: { initialData: ChartPayload }) {
  const { show } = useToast();
  const [data, setData] = useState(initialData);
  const [period, setPeriod] = useState<Period>('14');
  const [loading, setLoading] = useState(false);

  async function selectPeriod(next: Period) {
    if (loading || next === period) return;
    const previous = period;
    setPeriod(next);
    setLoading(true);
    try {
      const res = await fetch(`/api/charts?days=${next}`);
      const json = (await res.json()) as ApiResponse<ChartPayload>;
      if (!json.success) throw new Error(json.error);
      setData(json.data);
    } catch (e) {
      setPeriod(previous);
      show(e instanceof Error ? e.message : 'Could not load that period', 'error');
    } finally {
      setLoading(false);
    }
  }

  const periodTotal = Math.round(data.daily.reduce((s, d) => s + d.amount, 0) * 100) / 100;
  const average = data.daily.length > 0 ? Math.round(periodTotal / data.daily.length) : 0;
  const axisTick = { fontSize: 12, fill: 'hsl(var(--muted-foreground))' };

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle>Daily spending</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              <span className="font-semibold tabular-nums text-foreground">
                {formatCurrency(periodTotal)}
              </span>{' '}
              in {data.daily.length} days, about {formatCurrency(average)} a day
            </p>
          </div>
          <SegmentTabs
            options={PERIODS}
            value={period}
            onChange={(v) => void selectPeriod(v)}
            className="sm:w-64"
          />
        </CardHeader>
        <CardContent>
          <div className={`h-64 w-full transition-opacity ${loading ? 'opacity-50' : ''}`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.daily} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="label"
                  tick={axisTick}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={24}
                />
                <YAxis
                  tick={axisTick}
                  tickLine={false}
                  axisLine={false}
                  width={48}
                  tickFormatter={(v: number) => `₹${compactRupees.format(v)}`}
                />
                <Tooltip content={<DayTooltip />} cursor={{ fill: 'hsl(var(--muted))' }} />
                <Bar
                  dataKey="amount"
                  fill="hsl(var(--primary))"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={24}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {data.totalSpent > 0 ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>By category</CardTitle>
              <p className="text-sm text-muted-foreground">
                {data.periodLabel}, {formatCurrency(data.totalSpent)}
              </p>
            </CardHeader>
            <CardContent>
              <RankedBars
                total={data.totalSpent}
                items={data.byCategory.map((c) => ({ ...c, key: c.category }))}
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>By group</CardTitle>
              <p className="text-sm text-muted-foreground">Related categories together</p>
            </CardHeader>
            <CardContent>
              <RankedBars
                total={data.totalSpent}
                items={data.byGroup.map((g) => ({ ...g, key: g.groupId }))}
              />
            </CardContent>
          </Card>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Nothing spent this month yet.</p>
      )}
    </div>
  );
}
