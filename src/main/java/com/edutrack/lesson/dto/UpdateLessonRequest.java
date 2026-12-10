package com.edutrack.lesson.dto;

import jakarta.validation.constraints.Size;

/** Dars mavzusini yangilash so'rovi. */
public record UpdateLessonRequest(
        @Size(max = 255, message = "Mavzu 255 belgidan oshmasligi kerak")
        String topic
) {
}
