import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AttendanceToggle } from '@/components/shared/AttendanceToggle';
import { buildAttendanceRecords } from '@/components/shared/attendanceUtils';

// AttendanceToggle va saqlashga tayyorlanadigan yozuvlarni filtrlash testlari (TZ 15.9)
describe('AttendanceToggle va buildAttendanceRecords', () => {
  it('3 holatli tugmalarni chiqaradi va bosilganda yangi holatni uzatadi', () => {
    const onChange = vi.fn();
    render(
      <AttendanceToggle value={null} onChange={onChange} studentName="Aliyev Vali" />,
    );

    const borBtn = screen.getByRole('button', { name: 'Bor' });
    const kechBtn = screen.getByRole('button', { name: 'Kech' });
    const yoqBtn = screen.getByRole('button', { name: "Yo'q" });

    expect(borBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(kechBtn);
    expect(onChange).toHaveBeenCalledWith('LATE');
    fireEvent.click(yoqBtn);
    expect(onChange).toHaveBeenCalledWith('ABSENT');
  });

  it('saqlashda faqat holati belgilangan (status !== null) qatorlarni tanlaydi', () => {
    const records = buildAttendanceRecords([
      { studentId: 1, status: 'PRESENT', note: '  ' },
      { studentId: 2, status: null, note: 'hali belgilanmagan' },
      { studentId: 3, status: 'LATE', note: ' 10 daqiqa kechikdi ' },
    ]);

    expect(records).toEqual([
      { studentId: 1, status: 'PRESENT', note: undefined },
      { studentId: 3, status: 'LATE', note: '10 daqiqa kechikdi' },
    ]);
  });
});
