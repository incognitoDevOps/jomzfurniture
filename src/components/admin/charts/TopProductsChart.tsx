import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Package } from 'lucide-react';
import { useTopProducts } from '@/hooks/useDashboardCharts';
import { formatPrice } from '@/lib/formatters';
import type { DateRange } from '@/components/admin/DashboardDateRangePicker';

const chartConfig: ChartConfig = {
  revenue: { label: 'Revenue', color: 'hsl(var(--chart-5))' },
  quantity: { label: 'Units Sold', color: 'hsl(var(--chart-4))' },
};

interface Props {
  dateRange: DateRange;
}

const TopProductsChart = ({ dateRange }: Props) => {
  const { data, isLoading } = useTopProducts(5, dateRange.from, dateRange.to);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Package className="h-5 w-5 text-primary" />
          Top Products
        </CardTitle>
        <p className="text-xs text-muted-foreground">By revenue</p>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center h-[250px]">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
          </div>
        ) : !data || data.length === 0 ? (
          <div className="flex items-center justify-center h-[250px] text-muted-foreground text-sm">No sales data yet</div>
        ) : (
          <ChartContainer config={chartConfig} className="h-[250px] w-full">
            <BarChart data={data} layout="vertical" margin={{ top: 5, right: 10, left: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" horizontal={false} />
              <XAxis type="number" tickLine={false} axisLine={false} fontSize={11} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
              <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} fontSize={11} width={100} />
              <ChartTooltip content={<ChartTooltipContent formatter={(value, name) => name === 'revenue' ? formatPrice(Number(value)) : `${value} units`} />} />
              <Bar dataKey="revenue" fill="hsl(var(--chart-5))" radius={[0, 4, 4, 0]} barSize={20} />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
};

export default TopProductsChart;
