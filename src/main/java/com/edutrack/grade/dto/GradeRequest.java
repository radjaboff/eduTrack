package com.edutrack.grade.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/**
 * Topshirishga baho qo'yish so'rovi.
 *
 * @param score   ball (0 dan vazifaning maksimal balligacha)
 * @param comment izoh (ixtiyoriy)
 */
public record GradeRequest(
        @NotNull(message = "Ball kiritilishi shart")
        @DecimalMin(value = "0.00", message = "Ball manfiy bo'lmasligi kerak")
        @Digits(integer = 4, fraction = 2, message = "Ball formati noto'g'ri")
        BigDecimal score,

        @Size(max = 1000, message = "Izoh 1000 belgidan oshmasligi kerak")
        String comment
) {
}