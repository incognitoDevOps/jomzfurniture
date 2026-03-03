import { Badge } from '@/components/ui/badge';
import { Clock, AlertTriangle, AlertCircle, CheckCircle } from 'lucide-react';
import { getDeliveryUrgency } from '@/hooks/useDeliveryReminders';
import { cn } from '@/lib/utils';

interface DeliveryUrgencyBadgeProps {
  expectedDate: string | null;
  status: string;
  showIcon?: boolean;
}

export const DeliveryUrgencyBadge = ({ expectedDate, status, showIcon = true }: DeliveryUrgencyBadgeProps) => {
  const urgency = getDeliveryUrgency(expectedDate, status);
  
  if (!urgency.level) {
    return null;
  }

  const styles = {
    safe: 'bg-green-100 text-green-700 border-green-200',
    warning: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    danger: 'bg-orange-100 text-orange-700 border-orange-200',
    overdue: 'bg-red-100 text-red-700 border-red-200 animate-pulse',
  };

  const icons = {
    safe: CheckCircle,
    warning: Clock,
    danger: AlertTriangle,
    overdue: AlertCircle,
  };

  const Icon = icons[urgency.level];

  return (
    <Badge className={cn('gap-1', styles[urgency.level])}>
      {showIcon && <Icon className="h-3 w-3" />}
      {urgency.label}
    </Badge>
  );
};

export default DeliveryUrgencyBadge;
