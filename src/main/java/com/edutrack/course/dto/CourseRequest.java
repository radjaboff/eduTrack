package com.edutrack.course.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/**
 * Kurs yaratish va yangilash so'rovi.
 *
 * @param name           kurs nomi
 * @param description    tavsif (ixtiyoriy)
 * @param price          narxi (0 dan kam bo'lmasligi kerak)
 * @param durationMonths davomiyligi oyda (1-60)
 */
public record CourseRequest(
        @NotBlank(message = "Kurs nomi kiritilishi shart")
        @Size(max = 150, message = "Kurs nomi 150 belgidan oshmasligi kerak")
        String name,

        @Size(max = 2000, message = "Tavsif 2000 belgidan oshmasligi kerak")
        String description,

        @NotNull(message = "Narx kiritilishi shart")
        @DecimalMin(value = "0.00", message = "Narx manfiy bo'lmasligi kerak")
        @Digits(integer = 12, fraction = 2, message = "Narx formati noto'g'ri")
        BigDecimal price,

        @NotNull(message = "Davomiylik kiritilishi shart")
        @Min(value = 1, message = "Davomiylik kamida 1 oy")
        @Max(value = 60, message = "Davomiylik ko'pi bilan 60 oy")
        Integer durationMonths
) {
}