import { forwardRef, useId, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

// Standart matn kiritish maydoni parametr turlari
export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
}

// Label, yordamchi matn va xato xabarini birga ko'rsatuvchi Input komponenti
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, helperText, error, required, id, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-sm font-medium text-text">
            {label}
            {required && <span className="ml-1 text-danger" aria-hidden="true">*</span>}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={Boolean(error)}
          className={cn(
            'h-11 md:h-10 w-full rounded-control border bg-sidebar px-3 text-sm text-text placeholder:text-muted/70 transition-colors',
            'disabled:cursor-not-allowed disabled:bg-surface-2/60 disabled:text-muted',
            error
              ? 'border-danger focus-visible:outline-danger'
              : 'border-border hover:border-border-hover focus:border-primary-600',
            className,
          )}
          {...props}
        />
        {error ? (
          <p className="text-xs text-danger" role="alert">
            {error}
          </p>
        ) : helperText ? (
          <p className="text-xs text-muted">{helperText}</p>
        ) : null}
      </div>
    );
  },
);

Input.displayName = 'Input';
