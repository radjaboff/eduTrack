import type { DayOfWeek, ISODate } from '@/api/types';

// JS Date.getUTCDay() qiymatini backend DayOfWeek enumiga moslashtiradi
export const JS_DAY_TO_ENUM: DayOfWeek[] = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];

// Hafta kunlari uchun qisqa o'zbekcha nomlar
export const DAY_SHORT_UZ: Record<DayOfWeek, string> = {
  MONDAY: 'Du',
  TUESDAY: 'Se',
  WEDNESDAY: 'Ch',
  THURSDAY: 'Pa',
  FRIDAY: 'Ju',
  SATURDAY: 'Sh',
  SUNDAY: 'Ya',
};

export interface PickValidDatesOptions {
  startDate: ISODate;
  endDate?: ISODate | null;
  scheduleDays: DayOfWeek[];
  holidayDates: Iterable<ISODate>;
  occupiedDates?: Iterable<ISODate>;
  count: number;
}

// Berilgan boshlanish sanasidan boshlab guruh jadvaliga mos N ta dars sanasini tanlaydi;
// yakshanba (jadvalda bo'lmasa), bayram kunlari va band sanalar avtomatik tashlab o'tiladi.
export function pickNextValidLessonDates({
  startDate,
  endDate,
  scheduleDays,
  holidayDates,
  occupiedDates = [],
  count,
}: PickValidDatesOptions): ISODate[] {
  if (count <= 0 || scheduleDays.length === 0) return [];
  const allowedDays = new Set<DayOfWeek>(scheduleDays);
  const holidays = new Set<ISODate>(holidayDates);
  const occupied = new Set<ISODate>(occupiedDates);

  const cursor = new Date(`${startDate}T00:00:00Z`);
  const limit = new Date(`${startDate}T00:00:00Z`);
  limit.setUTCDate(limit.getUTCDate() + 730);

  const endLimit = endDate ? new Date(`${endDate}T00:00:00Z`) : null;
  const maxDate = endLimit && endLimit < limit ? endLimit : limit;

  const picked: ISODate[] = [];
  for (; cursor <= maxDate && picked.length < count; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
    const iso = cursor.toISOString().slice(0, 10);
    const dayEnum = JS_DAY_TO_ENUM[cursor.getUTCDay()];
    if (!allowedDays.has(dayEnum)) continue;
    if (holidays.has(iso)) continue;
    if (occupied.has(iso)) continue;
    picked.push(iso);
  }
  return picked;
}

// Sanani "DD/MM/YYYY" ko'rinishida formatlaydi (matrix ustuni va sarlavhasi uchun)
export function formatLessonDateShort(isoDate: ISODate): string {
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}
