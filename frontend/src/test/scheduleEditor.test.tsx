import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ScheduleEditor } from '@/components/shared/ScheduleEditor';
import { validateScheduleSlots } from '@/components/shared/scheduleValidation';

// ScheduleEditor validatsiya va UI xatti-harakat testlari (TZ 4.4, 15.9)
describe('ScheduleEditor va validateScheduleSlots', () => {
  it('bo‘sh jadvalni xato deb topadi', () => {
    expect(validateScheduleSlots([])).toContain('Kamida bitta');
  });

  it('bir hafta kuni ikki marta tanlansa xato qaytaradi', () => {
    const err = validateScheduleSlots([
      { dayOfWeek: 'MONDAY', startTime: '09:00', endTime: '10:30' },
      { dayOfWeek: 'MONDAY', startTime: '14:00', endTime: '15:30' },
    ]);
    expect(err).toContain('Dushanba');
  });

  it('boshlanish vaqti tugash vaqtidan keyin yoki teng bo‘lsa xato qaytaradi', () => {
    const err = validateScheduleSlots([
      { dayOfWeek: 'TUESDAY', startTime: '11:00', endTime: '10:00' },
    ]);
    expect(err).toContain('boshlanish vaqti');
  });

  it("to'g'ri jadval uchun null qaytaradi", () => {
    const err = validateScheduleSlots([
      { dayOfWeek: 'MONDAY', startTime: '09:00', endTime: '10:30' },
      { dayOfWeek: 'WEDNESDAY', startTime: '09:00', endTime: '10:30' },
    ]);
    expect(err).toBeNull();
  });

  it("Kun qo'shish tugmasi bosilganda yangi qator qo'shadi", () => {
    const onChange = vi.fn();
    render(
      <ScheduleEditor
        value={[{ dayOfWeek: 'MONDAY', startTime: '09:00', endTime: '10:30' }]}
        onChange={onChange}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /kun qo'shish/i }));
    expect(onChange).toHaveBeenCalledTimes(1);
    const updated = onChange.mock.calls[0][0];
    expect(updated).toHaveLength(2);
    expect(updated[1].dayOfWeek).toBe('TUESDAY');
  });
});
