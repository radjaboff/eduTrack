import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

// Tugma variantlari va o'lchamlari
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'icon';
  loading?: boolean;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-gradient-to-r from-blue-600 to-sky-500 text-white font-semibold hover:from-blue-500 hover:to-sky-400 border border-sky-400/30 shadow-glow',
  secondary:
    'bg-surface-2 text-text border border-border hover:border-border-hover hover:bg-white/5',
  ghost:
    'bg-transparent text-text border border-transparent hover:bg-white/5',
  danger:
    'bg-rose-600 text-white hover:bg-rose-500 border border-rose-400/20 shadow-sm',
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'h-9 px-3 text-xs',
  md: 'h-11 md:h-10 px-4 text-sm',
  icon: 'h-11 w-11 md:h-10 md:w-10 p-0',
};

// EduTrack standart tugma komponenti (loading holatida spinner ko'rsatadi va qayta bosilishini bloklaydi)
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading = false, disabled, children, type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center gap-2 rounded-control font-medium transition-all',
          'disabled:pointer-events-none disabled:opacity-50',
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className,
        )}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {children}
      </button>
    );
  },
);

Button.displayName = 'Button';
