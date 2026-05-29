'use client';

import { useCallback, useMemo, useState } from 'react';
import { useTheme } from 'next-themes';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency } from '@/lib/format';
import type { ChartPayload } from '@/types/chart';

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

const PERIOD_OPTIONS = [
  { days: 7, label: '7 days' },
  { days: 14, label: '14 days' },
  { days: 30, label: '30 days' },
] as const;

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number; name: string; color?: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border bg-background px-3 py-2 text-xs shadow-md">
      {label && <p className="font-medium mb-1">{label}</p>}
      {payload.map((entry, i) => (
        <p key={i} style={{ color: entry.color }}>
          {entry.name}: {formatCurrency(entry.value)}
        </p>
      ))}
    </div>
  );
}

type SpendingGraphsProps = {
  initialData: ChartPayload;
};

export function SpendingGraphs({ initialData }: SpendingGraphsProps) {
  const { resolvedTheme } = useTheme();
  const [data, setData] = useState(initialData);
  const [days, setDays] = useState(14);
  const [loading, setLoading] = useState(false);

  const axisTick = useMemo(
    () => ({
      fontSize: 10,
      fill: resolvedTheme === 'dark' ? 'hsl(215 20% 65%)' : 'hsl(215 16% 47%)',
    }),
    [resolvedTheme],
  );

  const load = useCallback(async (d: number) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/charts?days=${d}`);
      const json = (await res.json()) as ApiResponse<ChartPayload>;
      if (!json.success) throw new Error(json.error);
      setData(json.data);
    } catch {
      /* keep previous data */
    } finally {
      setLoading(false);
    }
  }, []);

  function selectPeriod(d: number) {
    setDays(d);
    if (d === 14) {
      setData(initialData);
      return;
    }
    void load(d);
  }

  const pieData = data.byCategory.map((c) => ({
    name: c.label,
    value: c.amount,
    fill: c.color,
  }));

  const hasData = data.totalSpent > 0 || data.daily.some((d) => d.amount > 0);

  if (!hasData) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-sm text-muted-foreground">
          No spending data yet. Add expenses to see graphs.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {PERIOD_OPTIONS.map((opt) => (
          <Button
            key={opt.days}
            type="button"
            size="sm"
            variant={days === opt.days ? 'default' : 'outline'}
            disabled={loading}
            onClick={() => selectPeriod(opt.days)}
          >
            {opt.label}
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Daily spending</CardTitle>
          <p className="text-xs text-muted-foreground">Your share per day</p>
        </CardHeader>
        <CardContent>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.daily} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="spendGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="label" tick={axisTick} interval="preserveStartEnd" />
                <YAxis tick={axisTick} tickFormatter={(v) => `₹${v}`} width={48} />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="amount"
                  name="Spent"
                  stroke="hsl(var(--primary))"
                  fill="url(#spendGradient)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Daily trend (line)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.daily} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="label" tick={axisTick} />
                <YAxis tick={axisTick} tickFormatter={(v) => `₹${v}`} width={48} />
                <Tooltip content={<ChartTooltip />} />
                <Line
                  type="monotone"
                  dataKey="amount"
                  name="Spent"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Category pie</CardTitle>
            <p className="text-xs text-muted-foreground">{data.periodLabel}</p>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(Number(value ?? 0))} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Category bars</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.byCategory}
                  layout="vertical"
                  margin={{ top: 4, right: 12, left: 4, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis type="number" tick={axisTick} tickFormatter={(v) => `₹${v}`} />
                  <YAxis type="category" dataKey="label" width={88} tick={{ ...axisTick, fontSize: 9 }} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="amount" name="Spent" radius={[0, 4, 4, 0]}>
                    {data.byCategory.map((entry) => (
                      <Cell key={entry.category} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Spending by group</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.byGroup} margin={{ top: 8, right: 8, left: 0, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="label" tick={axisTick} angle={-20} textAnchor="end" height={50} />
                <YAxis tick={axisTick} tickFormatter={(v) => `₹${v}`} width={48} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="amount" name="Spent" radius={[4, 4, 0, 0]}>
                  {data.byGroup.map((entry) => (
                    <Cell key={entry.groupId} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Month total</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-bold">{formatCurrency(data.totalSpent)}</p>
          <p className="text-sm text-muted-foreground mt-1">{data.periodLabel}</p>
        </CardContent>
      </Card>
    </div>
  );
}
