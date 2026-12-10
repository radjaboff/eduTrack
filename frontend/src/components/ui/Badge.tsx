import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

// Status badge rang turlari (Midnight Obsidian Pro yorqin shaffof konturlar bilan)
export type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'muted' | 'primary';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  success: 'bg-success-bg text-success ring-1 ring-inset ring-emerald-500/25',
  warning: 'bg-warning-bg text-warning ring-1 ring-inset ring-amber-500/25',
  danger: 'bg-danger-bg text-danger ring-1 ring-inset ring-rose-500/25',
  info: 'bg-info-bg text-info ring-1 ring-inset ring-sky-500/25',
  muted: 'bg-surface-2 text-muted ring-1 ring-inset ring-border',
  primary: 'bg-primary-50 text-sky-300 ring-1 ring-inset ring-blue-400/30',
};

// Holat va belgilarni ko'rsatuvchi yumaloq badge komponenti
export function Badge({ className, variant = 'muted', children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
        BADGE_CLASSES[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
