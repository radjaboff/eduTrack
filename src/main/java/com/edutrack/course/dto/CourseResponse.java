package com.edutrack.course.dto;

import com.edutrack.course.domain.Course;
import com.edutrack.course.domain.CourseStatus;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Kurs haqida javob.
 *
 * @param id             id
 * @param name           nomi
 * @param description    tavsifi
 * @param price          narxi
 * @param durationMonths davomiyligi (oy)
 * @param status         holati
 * @param createdAt      yaratilgan vaqt
 */
public record CourseResponse(Long id, String name, String description, BigDecimal price,
                             int durationMonths, CourseStatus status, Instant createdAt) {

    /** Entity'dan javob obyektini yaratadi */
    public static CourseResponse from(Course course) {
        return new CourseResponse(course.getId(), course.getName(), course.getDescription(), course.getPrice(),
                course.getDurationMonths(), course.getStatus(), course.getCreatedAt());
    }
}