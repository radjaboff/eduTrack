package com.edutrack.enrollment.dto;

import com.edutrack.enrollment.domain.Enrollment;
import com.edutrack.enrollment.domain.EnrollmentStatus;

import java.time.Instant;

/**
 * Yozilish haqida javob.
 *
 * @param id         yozilish id'si
 * @param groupId    guruh id'si
 * @param student    o'quvchi (id, to'liq ism, telefon)
 * @param status     holati
 * @param enrolledAt yozilgan vaqt
 * @param leftAt     chiqqan vaqt (faol bo'lsa null)
 */
public record EnrollmentResponse(Long id, Long groupId, StudentRef student,
                                 EnrollmentStatus status, Instant enrolledAt, Instant leftAt) {

    /** O'quvchining qisqa ma'lumoti. */
    public record StudentRef(Long id, String fullName, String phone) {
    }

    /** Entity'dan javob obyektini yaratadi (tranzaksiya ichida chaqirilishi kerak) */
    public static EnrollmentResponse from(Enrollment enrollment) {
        return new EnrollmentResponse(
                enrollment.getId(),
                enrollment.getGroup().getId(),
                new StudentRef(enrollment.getStudent().getId(),
                        enrollment.getStudent().getFirstName() + " " + enrollment.getStudent().getLastName(),
                        enrollment.getStudent().getPhone()),
                enrollment.getStatus(),
                enrollment.getCreatedAt(),
                enrollment.getLeftAt());
    }
}