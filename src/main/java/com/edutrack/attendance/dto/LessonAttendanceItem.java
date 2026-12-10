package com.edutrack.attendance.dto;

import com.edutrack.attendance.domain.AttendanceStatus;

/**
 * Darsdagi bitta o'quvchining holati.
 *
 * @param studentId o'quvchi id'si
 * @param fullName  to'liq ismi
 * @param status    holati (hali belgilanmagan bo'lsa null)
 * @param note      izoh
 */
public record LessonAttendanceItem(Long studentId, String fullName, AttendanceStatus status, String note) {
}