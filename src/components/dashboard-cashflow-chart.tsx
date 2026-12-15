'use client';

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { formatRupiah } from '@/lib/utils';

export interface CashflowPoint {
  month: string;
  income: number;
  expense: number;
}

const chartConfig = {
  income: {
    label: 'Pemasukan',
    color: 'var(--chart-1)',
  },
  expense: {
    label: 'Pengeluaran',
    color: 'var(--chart-4)',
  },
} satisfies ChartConfig;

function formatCompactRupiah(value: number) {
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1)}M`;
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}jt`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}rb`;
  return String(value);
}

export function DashboardCashflowChart({ data }: { data: CashflowPoint[] }) {
  return (
    <ChartContainer
      config={chartConfig}
      className="aspect-auto h-[220px] w-full min-w-0 sm:h-[260px]"
    >
      <BarChart
        accessibilityLayer
        data={data}
        margin={{ top: 8, right: 4, left: -12, bottom: 0 }}
      >
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="month"
          tickLine={false}
          tickMargin={8}
          axisLine={false}
          interval={0}
          tick={{ fontSize: 11 }}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={52}
          tick={{ fontSize: 11 }}
          tickFormatter={(v) => formatCompactRupiah(Number(v))}
        />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              formatter={(value, name) => (
                <div className="flex w-full items-center justify-between gap-4">
                  <span className="text-muted-foreground">
                    {name === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                  </span>
                  <span className="font-mono font-medium tabular-nums text-foreground">
                    {formatRupiah(Number(value))}
                  </span>
                </div>
              )}
            />
          }
        />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar
          dataKey="income"
          fill="var(--color-income)"
          radius={[4, 4, 0, 0]}
          maxBarSize={28}
        />
        <Bar
          dataKey="expense"
          fill="var(--color-expense)"
          radius={[4, 4, 0, 0]}
          maxBarSize={28}
        />
      </BarChart>
    </ChartContainer>
  );
}
