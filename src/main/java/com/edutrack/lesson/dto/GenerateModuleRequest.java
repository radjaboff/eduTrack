package com.edutrack.lesson.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

import java.time.LocalDate;

/**
 * Modul asosida N ta darsni avtomatik yaratish so'rovi.
 * Barcha maydonlar ixtiyoriy: berilmasa guruh sozlamalari va oxirgi dars sanasidan davom etadi.
 */
public record GenerateModuleRequest(
        @Min(value = 1, message = "Modul raqami kamida 1 bo'lishi kerak")
        Integer moduleNumber,

        LocalDate startDate,

        @Min(value = 1, message = "Darslar soni kamida 1 bo'lishi kerak")
        @Max(value = 60, message = "Darslar soni ko'pi bilan 60 bo'lishi kerak")
        Integer lessonsCount
) {
}
