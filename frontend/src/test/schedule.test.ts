import { describe, expect, it } from 'vitest';
import { formatLessonDateShort, pickNextValidLessonDates } from '@/utils/schedule';

describe('schedule modul va bayramlarni tashlab o‘tish', () => {
  it('12 ta darsli modulda bayram kunlarini va yakshanbani avtomatik tashlab o‘tadi', () => {
    // 2026-12-08 (seshanba) Konstitutsiya kuni bayrami tashlab o'tilishi kerak
    const dates = pickNextValidLessonDates({
      startDate: '2026-12-01',
      scheduleDays: ['TUESDAY', 'THURSDAY', 'SATURDAY'],
      holidayDates: ['2026-12-08'],
      count: 12,
    });

    expect(dates).toHaveLength(12);
    expect(dates).not.toContain('2026-12-08');
    // 1-dekabr (Se), 3-dekabr (Pa), 5-dekabr (Sh), 8-dekabr tashlab -> 10-dekabr (Pa)
    expect(dates.slice(0, 4)).toEqual([
      '2026-12-01',
      '2026-12-03',
      '2026-12-05',
      '2026-12-10',
    ]);
    // Yakshanba hech qachon kirmasligi kerak
    for (const iso of dates) {
      const day = new Date(`${iso}T00:00:00Z`).getUTCDay();
      expect(day).not.toBe(0);
    }
  });

  it('8 va 20 ta darsli moslashuvchan modullarni ham yaratadi va band sanalarni tashlaydi', () => {
    const eight = pickNextValidLessonDates({
      startDate: '2027-01-01',
      scheduleDays: ['MONDAY', 'WEDNESDAY', 'FRIDAY'],
      holidayDates: ['2027-01-01'],
      occupiedDates: ['2027-01-04'],
      count: 8,
    });

    expect(eight).toHaveLength(8);
    expect(eight).not.toContain('2027-01-01');
    expect(eight).not.toContain('2027-01-04');
    expect(eight[0]).toBe('2027-01-06');

    const twenty = pickNextValidLessonDates({
      startDate: '2027-02-01',
      scheduleDays: ['MONDAY', 'WEDNESDAY', 'FRIDAY'],
      holidayDates: [],
      count: 20,
    });
    expect(twenty).toHaveLength(20);
  });

  it('guruh tugash sanasidan tashqariga chiqmaydi va sanani DD/MM/YYYY formatlaydi', () => {
    const limited = pickNextValidLessonDates({
      startDate: '2027-03-01',
      endDate: '2027-03-05',
      scheduleDays: ['MONDAY', 'WEDNESDAY', 'FRIDAY'],
      holidayDates: [],
      count: 12,
    });

    expect(limited).toEqual(['2027-03-01', '2027-03-03', '2027-03-05']);
    expect(formatLessonDateShort('2026-12-09')).toBe('09/12/2026');
  });
});
