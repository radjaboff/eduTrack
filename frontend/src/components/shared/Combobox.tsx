import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Loader2, Search, X } from 'lucide-react';
import { useDebouncedValue } from '@/lib/useDebouncedValue';
import { cn } from '@/lib/utils';

export interface ComboboxOption {
  value: string;
  label: string;
  description?: string;
}

interface ComboboxProps {
  label?: string;
  required?: boolean;
  placeholder?: string;
  searchPlaceholder?: string;
  value: string;
  onChange: (value: string, option?: ComboboxOption) => void;
  onSearchChange: (search: string) => void;
  options: ComboboxOption[];
  isLoading?: boolean;
  error?: string;
  disabled?: boolean;
  emptyText?: string;
}

// Serverdan debounce bilan qidirib tanlash imkonini beruvchi Combobox komponenti (TZ 4.4)
export function Combobox({
  label,
  required,
  placeholder = 'Tanlang...',
  searchPlaceholder = 'Qidirish...',
  value,
  onChange,
  onSearchChange,
  options,
  isLoading = false,
  error,
  disabled = false,
  emptyText = 'Mos yozuv topilmadi',
}: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, 400);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputId = useId();

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    onSearchChange(debouncedQuery.trim());
  }, [debouncedQuery, onSearchChange]);

  // Tashqariga bosilganda ro'yxatni yopadi
  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div ref={containerRef} className="relative space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-text">
          {label}
          {required && <span className="ml-1 text-danger" aria-hidden="true">*</span>}
        </label>
      )}

      <button
        id={inputId}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-invalid={Boolean(error)}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'flex h-11 md:h-10 w-full items-center justify-between gap-2 rounded-control border bg-sidebar px-3 text-left text-sm transition-colors',
          'disabled:cursor-not-allowed disabled:bg-surface-2/60 disabled:text-muted',
          error ? 'border-danger' : 'border-border hover:border-border-hover',
        )}
      >
        <span className={cn('truncate', selectedOption ? 'text-text' : 'text-muted')}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {value && !disabled && (
            <span
              role="button"
              tabIndex={0}
              aria-label="Tanlovni tozalash"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.stopPropagation();
                  onChange('');
                }
              }}
              className="rounded p-0.5 text-muted hover:bg-white/10 hover:text-text"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDown className="h-4 w-4 text-muted" />
        </span>
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1 rounded-card border border-border bg-surface p-2 shadow-modal">
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-9 w-full rounded-control border border-border bg-bg pl-8 pr-3 text-sm text-text placeholder:text-muted"
            />
          </div>

          <div className="max-h-56 overflow-y-auto">
            {isLoading ? (
              <div className="flex items-center justify-center gap-2 py-5 text-xs text-muted">
                <Loader2 className="h-4 w-4 animate-spin" />
                Qidirilmoqda...
              </div>
            ) : options.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted">{emptyText}</p>
            ) : (
              options.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value, opt);
                      setOpen(false);
                    }}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-control px-2.5 py-2 text-left text-sm transition-colors',
                      isSelected ? 'bg-primary-50 text-primary-600' : 'hover:bg-white/5 text-text',
                    )}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium">{opt.label}</div>
                      {opt.description && (
                        <div className="truncate text-xs text-muted">{opt.description}</div>
                      )}
                    </div>
                    {isSelected && <Check className="h-4 w-4 shrink-0 text-primary-600" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {error && (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
