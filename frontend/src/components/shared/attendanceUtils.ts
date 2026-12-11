import type { AttendanceMark, AttendanceStatus } from '@/api/types';

// Davomat yozuvlari uchun saqlashga tayyor qatorlar ro'yxatini tuzadi (faqat belgilanganlar)
export function buildAttendanceRecords(
  items: { studentId: number; status: AttendanceStatus | null; note: string }[],
): AttendanceMark[] {
  return items
    .filter((item): item is { studentId: number; status: AttendanceStatus; note: string } =>
      item.status !== null && item.status !== undefined,
    )
    .map((item) => ({
      studentId: item.studentId,
      status: item.status,
      note: item.note.trim() ? item.note.trim() : undefined,
    }));
}
