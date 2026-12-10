package com.edutrack.attendance.dto;

import com.edutrack.attendance.domain.AttendanceStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Bitta o'quvchi uchun davomat belgisi.
 *
 * @param studentId o'quvchi id'si
 * @param status    holat: PRESENT, ABSENT yoki LATE
 * @param note      izoh (ixtiyoriy)
 */
public record AttendanceMark(
        @NotNull(message = "O'quvchi kiritilishi shart")
        Long studentId,

        @NotNull(message = "Holat kiritilishi shart")
        AttendanceStatus status,

        @Size(max = 255, message = "Izoh 255 belgidan oshmasligi kerak")
        String note
) {
}