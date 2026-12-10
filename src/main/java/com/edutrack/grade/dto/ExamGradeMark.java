package com.edutrack.grade.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/**
 * Bitta o'quvchining imtihon bahosi.
 *
 * @param studentId o'quvchi id'si
 * @param score     ball
 * @param comment   izoh (ixtiyoriy)
 */
public record ExamGradeMark(
        @NotNull(message = "O'quvchi kiritilishi shart")
        Long studentId,

        @NotNull(message = "Ball kiritilishi shart")
        @DecimalMin(value = "0.00", message = "Ball manfiy bo'lmasligi kerak")
        @Digits(integer = 4, fraction = 2, message = "Ball formati noto'g'ri")
        BigDecimal score,

        @Size(max = 1000, message = "Izoh 1000 belgidan oshmasligi kerak")
        String comment
) {
}