import { describe, expect, it } from 'vitest';
import {
  formatDate,
  formatDateTime,
  formatMoney,
  formatPercent,
  formatPhone,
  formatScore,
  normalizePhone,
} from '@/lib/format';

// Formatlash funksiyalari uchun birlik testlar (TZ 3.5, 15.9)
describe('format funksiyalari', () => {
  it('sanani dd.MM.yyyy formatiga keltiradi', () => {
    expect(formatDate('2027-03-01')).toBe('01.03.2027');
    expect(formatDate(null)).toBe('—');
  });

  it('UTC instantni Toshkent (UTC+5) vaqtida ko‘rsatadi', () => {
    expect(formatDateTime('2027-03-01T10:00:00Z')).toBe('01.03.2027 15:00');
  });

  it("pulni bo'shliqlar bilan so'mda formatlaydi", () => {
    expect(formatMoney(500000)).toBe("500 000 so'm");
    expect(formatMoney(1250000.5, 'UZS')).toBe("1 250 000,50 so'm");
  });

  it('foiz va ballni vergul bilan ortiqcha nollarsiz formatlaydi', () => {
    expect(formatPercent(62.5)).toBe('62,5%');
    expect(formatScore(8)).toBe('8');
    expect(formatScore(8.5)).toBe('8,5');
  });

  it('telefon raqamini maskalaydi va normallashtiradi', () => {
    expect(formatPhone('+998901234567')).toBe('+998 90 123 45 67');
    expect(normalizePhone('+998 90 123 45 67')).toBe('+998901234567');
  });
});
