package com.edutrack.lesson.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/** Darsni ko'chirish, surish yoki bekor qilish so'rovi. */
public record RescheduleLessonRequest(
        @NotNull(message = "Ko'chirish usuli ko'rsatilishi shart")
        RescheduleMode mode,

        LocalDate newDate,

        @Size(max = 255, message = "Sabab 255 belgidan oshmasligi kerak")
        String reason
) {
}
