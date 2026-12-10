import type { DayOfWeek, ScheduleSlot } from '@/api/types';
import { DAY_OF_WEEK_LABELS } from '@/lib/enums';

// Hafta kunlari tartibi
export const WEEK_DAYS: DayOfWeek[] = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
];

// Dars jadvali qatorlarini tekshiradi: kamida 1 qator, kun takrorlanmasligi, boshlanish tugashdan oldin (TZ 4.4, 15.9)
export function validateScheduleSlots(slots: ScheduleSlot[]): string | null {
  if (!slots || slots.length === 0) {
    return 'Kamida bitta dars vaqti kiritilishi shart';
  }
  const seenDays = new Set<DayOfWeek>();
  for (let i = 0; i < slots.length; i += 1) {
    const slot = slots[i];
    if (seenDays.has(slot.dayOfWeek)) {
      return `${DAY_OF_WEEK_LABELS[slot.dayOfWeek].full} kuni ikki marta tanlangan`;
    }
    seenDays.add(slot.dayOfWeek);

    const start = slot.startTime.slice(0, 5);
    const end = slot.endTime.slice(0, 5);
    if (!start || !end) {
      return `${i + 1}-qator uchun boshlanish va tugash vaqtini kiriting`;
    }
    if (start >= end) {
      return `${DAY_OF_WEEK_LABELS[slot.dayOfWeek].full}: boshlanish vaqti tugash vaqtidan oldin bo'lishi kerak`;
    }
  }
  return null;
}
