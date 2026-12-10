package com.edutrack.enrollment.repository;

import java.time.Instant;

/** O'quvchining guruhdagi yozilish davri (so'rov natijasi uchun proyeksiya). */
public interface EnrollmentSpan {

    /** O'quvchi id'si */
    Long getStudentId();

    /** Guruh id'si */
    Long getGroupId();

    /** Birinchi yozilgan vaqt */
    Instant getFirstEnrolledAt();

    /** Oxirgi chiqqan vaqt (hech qachon chiqmagan bo'lsa null) */
    Instant getLastLeftAt();

    /** Hozir faol yozilishlar soni (0 bo'lsa guruhdan chiqqan) */
    Long getActiveCount();
}