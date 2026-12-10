import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

// EduTrack standart karta konteyneri (mobilda 16px, desktopda 24px ichki masofa, radius 12px)
export function Card({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-card border border-border bg-surface p-4 md:p-6 shadow-card',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
