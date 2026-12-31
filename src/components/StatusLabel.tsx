import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { AppointmentStatus } from '../types';

interface StatusLabelProps {
  status: AppointmentStatus;
  compact?: boolean;
}

const STATUS_CONFIG: Record<
  AppointmentStatus,
  { label: string; textClass: string; Icon: typeof CheckCircle2 }
> = {
  confirmed: {
    label: 'Confirmed',
    textClass: 'text-[#1c5132]',
    Icon: CheckCircle2,
  },
  rescheduled: {
    label: 'Rescheduled',
    textClass: 'text-[#7b4d08]',
    Icon: Clock,
  },
  cancelled: {
    label: 'Cancelled',
    textClass: 'text-[#8e2424]',
    Icon: XCircle,
  },
};

export function StatusLabel({ status, compact = false }: StatusLabelProps) {
  const { label, textClass, Icon } = STATUS_CONFIG[status];
  return (
    <span
      className={`inline-flex items-center gap-1 font-medium whitespace-nowrap ${textClass} ${
        compact ? 'text-[11px]' : 'text-xs'
      }`}
    >
      <Icon className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
