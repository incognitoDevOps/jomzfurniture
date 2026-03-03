import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Line, ComposedChart, Legend } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users } from 'lucide-react';
import { useCustomerAnalytics } from '@/hooks/useDashboardCharts';
import type { DateRange } from '@/components/admin/DashboardDateRangePicker';

const chartConfig: ChartConfig = {
  newCustomers: {
    label: 'New Customers',
    color: 'hsl(var(--chart-4))',
  },
  orderingCustomers: {
    label: 'Ordering Customers',
    color: 'hsl(var(--chart-1))',
  },
};

interface Props {
  dateRange: DateRange;
}

const CustomerAnalyticsChart = ({ dateRange }: Props) => {
  const { data, isLoading } = useCustomerAnalytics(dateRange.from, dateRange.to);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Users className="h-5 w-5 text-primary" />
          Customers vs Orders
        </CardTitle>
        <p className="text-xs text-muted-foreground">New signups vs customers placing orders</p>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center h-[250px]">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
          </div>
        ) : !data || data.length === 0 ? (
          <div className="flex items-center justify-center h-[250px] text-muted-foreground text-sm">
            No data yet
          </div>
        ) : (
          <ChartContainer config={chartConfig} className="h-[250px] w-full">
            <ComposedChart data={data} margin={{ top: 5, right: 10, left: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                fontSize={11}
                interval="preserveStartEnd"
                tickMargin={8}
              />
              <YAxis tickLine={false} axisLine={false} fontSize={11} width={30} allowDecimals={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Legend
                verticalAlign="bottom"
                height={30}
                formatter={(value) => (
                  <span className="text-xs text-muted-foreground">{chartConfig[value as keyof typeof chartConfig]?.label || value}</span>
                )}
              />
              <Bar dataKey="newCustomers" fill="hsl(var(--chart-4))" radius={[4, 4, 0, 0]} barSize={16} />
              <Line
                type="monotone"
                dataKey="orderingCustomers"
                stroke="hsl(var(--chart-1))"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </ComposedChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
};

export default CustomerAnalyticsChart;
