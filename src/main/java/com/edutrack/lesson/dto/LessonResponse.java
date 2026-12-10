package com.edutrack.lesson.dto;

import com.edutrack.lesson.domain.Lesson;
import com.edutrack.lesson.domain.LessonStatus;

import java.time.Instant;
import java.time.LocalDate;

/** Dars javobi (modul, tartib raqami va holat bilan). */
public record LessonResponse(
        Long id,
        Long groupId,
        LocalDate lessonDate,
        String topic,
        int moduleNumber,
        Integer lessonOrder,
        LessonStatus status,
        Instant createdAt
) {

    /** Entity'dan javob obyektini yaratadi */
    public static LessonResponse from(Lesson lesson) {
        return new LessonResponse(
                lesson.getId(),
                lesson.getGroup().getId(),
                lesson.getLessonDate(),
                lesson.getTopic(),
                lesson.getModuleNumber(),
                lesson.getLessonOrder(),
                lesson.getStatus(),
                lesson.getCreatedAt()
        );
    }
}