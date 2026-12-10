package com.edutrack.attendance.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Darsga ommaviy davomat belgilash so'rovi.
 *
 * @param records o'quvchilar belgilari (1 dan 200 gacha, bir o'quvchi bir marta)
 */
public record MarkAttendanceRequest(
        @NotEmpty(message = "Kamida bitta belgi kiritilishi shart")
        @Size(max = 200, message = "Bir so'rovda 200 tadan ko'p belgi yuborib bo'lmaydi")
        @Valid
        List<AttendanceMark> records
) {
}