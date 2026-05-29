'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { InsightsPayload } from '@/types/insights';

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

export function InsightsPanel() {
  const [data, setData] = useState<InsightsPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadInsights() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/insights');
      const json = (await res.json()) as ApiResponse<InsightsPayload>;
      if (!json.success) {
        throw new Error(json.error);
      }
      setData(json.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load insights');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-base">AI insights</CardTitle>
        <Button type="button" size="sm" variant="outline" onClick={loadInsights} disabled={loading}>
          {loading ? 'Loading…' : data ? 'Refresh' : 'Generate'}
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && <p className="text-sm text-destructive">{error}</p>}

        {!data && !error && (
          <p className="text-sm text-muted-foreground">
            Get a spending summary, warnings, and trends for this month.
          </p>
        )}

        {data && (
          <>
            <p className="text-sm">{data.insights.summary}</p>

            {data.insights.warnings.length > 0 && (
              <div>
                <p className="text-xs font-medium text-destructive mb-1">Warnings</p>
                <ul className="list-disc pl-4 text-sm space-y-1">
                  {data.insights.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            {data.insights.trends.length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1">Trends</p>
                <ul className="list-disc pl-4 text-sm space-y-1">
                  {data.insights.trends.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
