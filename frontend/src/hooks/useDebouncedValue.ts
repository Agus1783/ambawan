import { useEffect, useState } from 'react';

/**
 * Nilai yang tertunda `delayMs` dari nilai sumbernya (debounce).
 * Dipakai pencarian tugas: ketikan pengguna tidak langsung memanggil
 * API, hanya nilai terakhir setelah berhenti mengetik yang diteruskan.
 */
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
