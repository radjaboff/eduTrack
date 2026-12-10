package com.edutrack.lesson.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/**
 * Dars yaratish so'rovi.
 *
 * @param lessonDate dars sanasi (guruh boshlanish va tugash sanalari oralig'ida)
 * @param topic      dars mavzusi (ixtiyoriy)
 */
public record CreateLessonRequest(
        @NotNull(message = "Dars sanasi kiritilishi shart")
        LocalDate lessonDate,

        @Size(max = 255, message = "Mavzu 255 belgidan oshmasligi kerak")
        String topic
) {
}