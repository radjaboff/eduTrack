package com.edutrack.attendance.dto;

import com.edutrack.attendance.domain.AttendanceStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * O'quvchining davomat hisoboti.
 *
 * @param student       o'quvchi (id va to'liq ism)
 * @param presentCount  "bor" darslar soni
 * @param lateCount     "kech qoldi" darslar soni
 * @param absentCount   "yo'q" darslar soni
 * @param markedLessons davomat belgilangan darslar soni
 * @param percent       davomat foizi
 * @param lateWeight    hisobda ishlatilgan "kech qoldi" vazni
 * @param records       yozuvlar (yangisi birinchi)
 */
public record StudentAttendanceResponse(StudentRef student, long presentCount, long lateCount, long absentCount,
                                        long markedLessons, BigDecimal percent, BigDecimal lateWeight,
                                        List<AttendanceItem> records) {

    /** O'quvchining qisqa ma'lumoti. */
    public record StudentRef(Long id, String fullName) {
    }

    /** Bitta darsdagi yozuv. */
    public record AttendanceItem(Long lessonId, LocalDate lessonDate, Long groupId, String groupName,
                                 AttendanceStatus status, String note) {
    }
}