package com.edutrack.lesson.dto;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

/**
 * Jadval asosida darslarni avtomatik yaratish so'rovi.
 *
 * @param from boshlanish sanasi (shu sana ham kiradi)
 * @param to   tugash sanasi (shu sana ham kiradi); oraliq 366 kundan oshmasligi kerak
 */
public record GenerateLessonsRequest(
        @NotNull(message = "Boshlanish sanasi kiritilishi shart")
        LocalDate from,

        @NotNull(message = "Tugash sanasi kiritilishi shart")
        LocalDate to
) {
}