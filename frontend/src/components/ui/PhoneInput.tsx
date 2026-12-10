import { forwardRef, useId, type ChangeEvent, type InputHTMLAttributes } from 'react';
import { maskUzPhone, normalizePhone } from '@/lib/format';
import { cn } from '@/lib/utils';

// Telefon kiritish maydoni parametrlari
export interface PhoneInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange' | 'value'> {
  label?: string;
  helperText?: string;
  error?: string;
  value?: string;
  onChange?: (normalizedValue: string) => void;
}

// +998 XX XXX XX XX maskasi bilan telefon raqami kiritish komponenti (TZ 3.5, 4.4)
export const PhoneInput = forwardRef<HTMLInputElement, PhoneInputProps>(
  ({ className, label, helperText, error, required, id, value = '', onChange, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    const displayValue = value ? maskUzPhone(value) : '';

    // Foydalanuvchi yozganda maskalab, tashqariga +998XXXXXXXXX ko'rinishida uzatadi
    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
      const masked = maskUzPhone(e.target.value);
      const normalized = normalizePhone(masked);
      onChange?.(normalized === '+998' && e.target.value.length < 4 ? '' : normalized);
    };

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
          type="tel"
          inputMode="numeric"
          placeholder="+998 90 123 45 67"
          value={displayValue}
          onChange={handleChange}
          required={required}
          aria-invalid={Boolean(error)}
          className={cn(
            'h-11 md:h-10 w-full rounded-control border bg-sidebar px-3 text-sm text-text tabular-nums placeholder:text-muted/70 transition-colors',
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

PhoneInput.displayName = 'PhoneInput';
