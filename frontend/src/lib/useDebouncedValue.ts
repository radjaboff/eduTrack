import { useEffect, useState } from 'react';

// Qidiruv va filtr qiymatlarini berilgan millisekund (standart 400 ms) kechiktirib qaytaruvchi hook
export function useDebouncedValue<T>(value: T, delayMs = 400): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(value);
    }, delayMs);

    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
