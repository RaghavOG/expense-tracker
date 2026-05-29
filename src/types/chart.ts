export type DailySpendPoint = {
  date: string;
  label: string;
  amount: number;
};

export type CategoryChartPoint = {
  category: string;
  label: string;
  amount: number;
  color: string;
};

export type GroupChartPoint = {
  groupId: string;
  label: string;
  amount: number;
  color: string;
};

export type ChartPayload = {
  periodLabel: string;
  totalSpent: number;
  byCategory: CategoryChartPoint[];
  byGroup: GroupChartPoint[];
  daily: DailySpendPoint[];
};
