import { useState } from 'react';
import { format, subDays, startOfDay, endOfDay } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export interface DateRange {
  from: Date;
  to: Date;
}

const PRESETS = [
  { label: 'Last 7 days', value: '7' },
  { label: 'Last 14 days', value: '14' },
  { label: 'Last 30 days', value: '30' },
  { label: 'Last 60 days', value: '60' },
  { label: 'Last 90 days', value: '90' },
  { label: 'Custom', value: 'custom' },
];

interface Props {
  dateRange: DateRange;
  onDateRangeChange: (range: DateRange) => void;
}

const DashboardDateRangePicker = ({ dateRange, onDateRangeChange }: Props) => {
  const [preset, setPreset] = useState('30');

  const handlePresetChange = (value: string) => {
    setPreset(value);
    if (value !== 'custom') {
      const days = parseInt(value);
      onDateRangeChange({
        from: startOfDay(subDays(new Date(), days)),
        to: endOfDay(new Date()),
      });
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={preset} onValueChange={handlePresetChange}>
        <SelectTrigger className="w-[140px] h-9 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PRESETS.map((p) => (
            <SelectItem key={p.value} value={p.value}>
              {p.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {preset === 'custom' && (
        <div className="flex items-center gap-1">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn('h-9 text-xs gap-1', !dateRange.from && 'text-muted-foreground')}>
                <CalendarIcon className="h-3.5 w-3.5" />
                {dateRange.from ? format(dateRange.from, 'MMM dd') : 'From'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={dateRange.from}
                onSelect={(d) => d && onDateRangeChange({ ...dateRange, from: startOfDay(d) })}
                disabled={(d) => d > new Date()}
                initialFocus
                className={cn('p-3 pointer-events-auto')}
              />
            </PopoverContent>
          </Popover>
          <span className="text-xs text-muted-foreground">–</span>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn('h-9 text-xs gap-1', !dateRange.to && 'text-muted-foreground')}>
                <CalendarIcon className="h-3.5 w-3.5" />
                {dateRange.to ? format(dateRange.to, 'MMM dd') : 'To'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={dateRange.to}
                onSelect={(d) => d && onDateRangeChange({ ...dateRange, to: endOfDay(d) })}
                disabled={(d) => d > new Date() || d < dateRange.from}
                initialFocus
                className={cn('p-3 pointer-events-auto')}
              />
            </PopoverContent>
          </Popover>
        </div>
      )}
    </div>
  );
};

export default DashboardDateRangePicker;
