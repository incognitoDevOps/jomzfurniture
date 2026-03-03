import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CreditCard } from 'lucide-react';
import { usePaymentMethodsBreakdown } from '@/hooks/useDashboardCharts';
import { formatPrice } from '@/lib/formatters';
import type { DateRange } from '@/components/admin/DashboardDateRangePicker';

const chartConfig: ChartConfig = {
  orders: { label: 'Orders', color: 'hsl(var(--chart-2))' },
  revenue: { label: 'Revenue', color: 'hsl(var(--chart-1))' },
};

interface Props {
  dateRange: DateRange;
}

const PaymentMethodsChart = ({ dateRange }: Props) => {
  const { data, isLoading } = usePaymentMethodsBreakdown(dateRange.from, dateRange.to);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <CreditCard className="h-5 w-5 text-primary" />
          Payment Methods
        </CardTitle>
        <p className="text-xs text-muted-foreground">Orders & revenue by method</p>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center h-[250px]">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
          </div>
        ) : !data || data.length === 0 ? (
          <div className="flex items-center justify-center h-[250px] text-muted-foreground text-sm">No data yet</div>
        ) : (
          <ChartContainer config={chartConfig} className="h-[250px] w-full">
            <BarChart data={data} margin={{ top: 5, right: 10, left: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="method" tickLine={false} axisLine={false} fontSize={11} tickMargin={8} />
              <YAxis yAxisId="left" tickLine={false} axisLine={false} fontSize={11} width={35} />
              <YAxis yAxisId="right" orientation="right" tickLine={false} axisLine={false} fontSize={11} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} width={40} />
              <ChartTooltip content={<ChartTooltipContent formatter={(value, name) => name === 'revenue' ? formatPrice(Number(value)) : `${value} orders`} />} />
              <Bar yAxisId="left" dataKey="orders" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} barSize={32} />
              <Bar yAxisId="right" dataKey="revenue" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} barSize={32} />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
};

export default PaymentMethodsChart;
