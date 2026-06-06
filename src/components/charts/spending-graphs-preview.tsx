'use client';

import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency } from '@/lib/format';
import type { ChartPayload } from '@/types/chart';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

type SpendingGraphsPreviewProps = {
  data: ChartPayload;
};

/** Compact charts for dashboard — links to full /charts page */
export function SpendingGraphsPreview({ data }: SpendingGraphsPreviewProps) {
  const pieData = data.byCategory.slice(0, 6).map((c) => ({
    name: c.label,
    value: c.amount,
    fill: c.color,
  }));

  if (data.totalSpent <= 0) {
    return (
      <Card>
        <CardContent className="p-4 text-sm text-muted-foreground">
          Add expenses to see charts.{' '}
          <Link href="/charts" className="text-primary underline">
            Charts
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold tracking-tight">Spending</h2>
        <Button asChild variant="outline" size="sm">
          <Link href="/charts">View all</Link>
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Category split</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={72}
                  label={({ name, percent }) =>
                    percent && percent > 0.08 ? `${name} ${(percent * 100).toFixed(0)}%` : ''
                  }
                  labelLine={false}
                >
                  {pieData.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(Number(v ?? 0))} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Top categories</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.byCategory.slice(0, 8)}
                margin={{ top: 4, right: 4, left: 0, bottom: 40 }}
              >
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 8 }}
                  angle={-35}
                  textAnchor="end"
                  height={48}
                  interval={0}
                />
                <YAxis tick={{ fontSize: 9 }} width={40} tickFormatter={(v) => `₹${v}`} />
                <Tooltip formatter={(v) => formatCurrency(Number(v ?? 0))} />
                <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                  {data.byCategory.slice(0, 8).map((entry) => (
                    <Cell key={entry.category} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
