import { cn } from '@/lib/utils';

interface ProgressBarProps {
  value: number;
  tone?: 'auto' | 'primary';
  className?: string;
}

// Foiz ko'rsatkichini rangli chiziqda aks ettiradi (80+ yashil, 50-79 sariq, <50 qizil, TZ 4.4)
export function ProgressBar({ value, tone = 'auto', className }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));

  const barColor =
    tone === 'primary'
      ? 'bg-gradient-to-r from-blue-500 to-cyan'
      : clamped >= 80
        ? 'bg-success'
        : clamped >= 50
          ? 'bg-warning'
          : 'bg-danger';

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-surface-2', className)}
    >
      <div
        className={cn('h-full rounded-full transition-all duration-300', barColor)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
