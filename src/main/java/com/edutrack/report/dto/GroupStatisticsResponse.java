package com.edutrack.report.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * Guruh statistikasi (faqat hozirgi faol o'quvchilar bo'yicha).
 *
 * @param group                   guruh (id va nom)
 * @param enrolledCount           faol o'quvchilar soni
 * @param maxStudents             sig'im
 * @param averageAttendancePercent guruhning davomat foizi
 * @param averageGradePercent     o'quvchilar o'rtacha baholarining o'rtachasi
 * @param students                o'quvchilar bo'yicha ko'rsatkichlar
 */
public record GroupStatisticsResponse(GroupRef group, long enrolledCount, int maxStudents,
                                      BigDecimal averageAttendancePercent, BigDecimal averageGradePercent,
                                      List<StudentStat> students) {

    /** Guruhning qisqa ma'lumoti. */
    public record GroupRef(Long id, String name) {
    }

    /** O'quvchi ko'rsatkichlari: davomat foizi, o'rtacha baho va belgilangan darslar soni. */
    public record StudentStat(Long studentId, String fullName, BigDecimal attendancePercent,
                              BigDecimal averageGradePercent, long markedLessons) {
    }
}