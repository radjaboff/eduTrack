import { format, parseISO } from 'date-fns';

// Toshkent vaqt zonasi UTC+5 (millisekundlarda)
const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;

// ISO sanani (2027-03-01) UI formatiga (01.03.2027) o'giradi
export function formatDate(isoDate?: string | null): string {
  if (!isoDate) return '—';
  const parsed = parseISO(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return format(parsed, 'dd.MM.yyyy');
}

// Dars vaqtini (09:00:00 yoki 09:00) HH:mm ko'rinishiga keltiradi
export function formatTime(isoTime?: string | null): string {
  if (!isoTime) return '—';
  return isoTime.slice(0, 5);
}

// UTC Instant vaqtini Toshkent (UTC+5) vaqtida "dd.MM.yyyy HH:mm" formatida qaytaradi
export function formatDateTime(isoInstant?: string | null): string {
  if (!isoInstant) return '—';
  const date = new Date(isoInstant);
  if (Number.isNaN(date.getTime())) return isoInstant;
  const tashkentMs = date.getTime() + TASHKENT_OFFSET_MS;
  const shifted = new Date(tashkentMs);
  const dd = String(shifted.getUTCDate()).padStart(2, '0');
  const mm = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = shifted.getUTCFullYear();
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const min = String(shifted.getUTCMinutes()).padStart(2, '0');
  return `${dd}.${mm}.${yyyy} ${hh}:${min}`;
}

// Pul summasini valyuta bilan formatlaydi (UZS = so'm, masalan: 500 000 so'm)
export function formatMoney(amount?: number | null, currency = 'UZS'): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '—';
  const rounded = Math.round(amount * 100) / 100;
  const [intPart, decPart] = rounded.toString().split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const suffix = currency === 'UZS' ? "so'm" : currency;
  if (decPart && Number(decPart) !== 0) {
    return `${formattedInt},${decPart.padEnd(2, '0')} ${suffix}`;
  }
  return `${formattedInt} ${suffix}`;
}

// Foizni vergul bilan formatlaydi (masalan: 62.5 -> 62,5%)
export function formatPercent(value?: number | null): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  const rounded = Math.round(value * 10) / 10;
  return `${String(rounded).replace('.', ',')}%`;
}

// Ballni ortiqcha nollarsiz formatlaydi (masalan: 8.00 -> 8, 8.50 -> 8,5)
export function formatScore(value?: number | null): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  const rounded = Math.round(value * 100) / 100;
  return String(rounded).replace('.', ',');
}

// Telefon raqamini UI maskasida ko'rsatadi (+998901234567 -> +998 90 123 45 67)
export function formatPhone(phone?: string | null): string {
  if (!phone) return '—';
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('998')) {
    const p1 = digits.slice(3, 5);
    const p2 = digits.slice(5, 8);
    const p3 = digits.slice(8, 10);
    const p4 = digits.slice(10, 12);
    return `+998 ${p1} ${p2} ${p3} ${p4}`;
  }
  return phone;
}

// Kiritilgan telefon matnini backend formatiga (+998XXXXXXXXX) tozalaydi
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('998')) {
    return `+${digits.slice(0, 12)}`;
  }
  if (digits.length === 9) {
    return `+998${digits}`;
  }
  return `+${digits}`;
}

// Telefon inputiga yozishda maska (+998 XX XXX XX XX) qo'llaydi
export function maskUzPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  const local = digits.startsWith('998') ? digits.slice(3, 12) : digits.slice(0, 9);
  let res = '+998';
  if (local.length > 0) res += ` ${local.slice(0, 2)}`;
  if (local.length > 2) res += ` ${local.slice(2, 5)}`;
  if (local.length > 5) res += ` ${local.slice(5, 7)}`;
  if (local.length > 7) res += ` ${local.slice(7, 9)}`;
  return res;
}

// Ism va familiyadan bosh harflarni ajratib beradi (avatar uchun)
export function getInitials(firstName?: string | null, lastName?: string | null): string {
  const f = (firstName ?? '').trim().charAt(0).toUpperCase();
  const l = (lastName ?? '').trim().charAt(0).toUpperCase();
  return `${f}${l}` || 'ET';
}

// Fayl hajmini o'qishga qulay formatga o'giradi (bayt -> KB / MB)
export function formatFileSize(bytes?: number | null): string {
  if (bytes === null || bytes === undefined) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

// Toshkent vaqti (UTC+5) bo'yicha bugungi ISO sanani (YYYY-MM-DD) qaytaradi
export function todayTashkentIso(): string {
  const shifted = new Date(Date.now() + TASHKENT_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Toshkent vaqti (UTC+5) bo'yicha N kun oldingi ISO sanani (YYYY-MM-DD) qaytaradi
export function daysAgoTashkentIso(daysBack: number): string {
  const shifted = new Date(Date.now() + TASHKENT_OFFSET_MS - daysBack * 86_400_000);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Toshkent vaqtida kiritilgan datetime-local (YYYY-MM-DDTHH:mm) qiymatini UTC ISO Instant ga o'giradi
export function tashkentDateTimeToUtcIso(localValue: string): string {
  const normalized = localValue.length === 16 ? `${localValue}:00` : localValue;
  return new Date(`${normalized}+05:00`).toISOString();
}
