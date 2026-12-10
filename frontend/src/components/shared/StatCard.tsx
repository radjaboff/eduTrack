import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: ReactNode;
  tone?: 'default' | 'success' | 'warning' | 'danger' | 'primary';
}

const TONE_CLASSES: Record<NonNullable<StatCardProps['tone']>, string> = {
  default: 'bg-surface-2 text-muted ring-1 ring-inset ring-border',
  primary: 'bg-primary-50 text-sky-400 ring-1 ring-inset ring-blue-400/30',
  success: 'bg-success-bg text-success ring-1 ring-inset ring-emerald-500/25',
  warning: 'bg-warning-bg text-warning ring-1 ring-inset ring-amber-500/25',
  danger: 'bg-danger-bg text-danger ring-1 ring-inset ring-rose-500/25',
};

// Dashboard va hisobotlar uchun asosiy ko'rsatkich kartasi (TZ 4.4)
export function StatCard({
  title,
  value,
  subtitle,
  icon,
  tone = 'primary',
}: StatCardProps) {
  return (
    <Card className="flex items-start justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <p className="text-xs font-medium text-muted">{title}</p>
        <p className="truncate text-2xl font-semibold text-text tabular-nums">{value}</p>
        {subtitle && <p className="text-xs text-muted tabular-nums">{subtitle}</p>}
      </div>
      {icon && (
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-control',
            TONE_CLASSES[tone],
          )}
        >
          {icon}
        </div>
      )}
    </Card>
  );
}
