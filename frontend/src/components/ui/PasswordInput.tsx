import { forwardRef, useId, useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';

// Parol maydoni parametrlari
export interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  helperText?: string;
  error?: string;
}

// Ko'rsatish va yashirish tugmasiga ega Parol input komponenti (TZ 4.7)
export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ className, label, helperText, error, required, id, ...props }, ref) => {
    const [visible, setVisible] = useState(false);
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
        <div className="relative">
          <input
            ref={ref}
            id={inputId}
            type={visible ? 'text' : 'password'}
            required={required}
            aria-invalid={Boolean(error)}
            className={cn(
              'h-11 md:h-10 w-full rounded-control border bg-sidebar pl-3 pr-11 text-sm text-text placeholder:text-muted/70 transition-colors',
              'disabled:cursor-not-allowed disabled:bg-surface-2/60 disabled:text-muted',
              error
                ? 'border-danger focus-visible:outline-danger'
                : 'border-border hover:border-border-hover focus:border-primary-600',
              className,
            )}
            {...props}
          />
          <button
            type="button"
            onClick={() => setVisible((prev) => !prev)}
            aria-label={visible ? 'Parolni yashirish' : "Parolni ko'rsatish"}
            className="absolute right-1 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-white/10 hover:text-text"
          >
            {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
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

PasswordInput.displayName = 'PasswordInput';
