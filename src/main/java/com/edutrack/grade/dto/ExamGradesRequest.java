package com.edutrack.grade.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

/**
 * Imtihon baholarini ommaviy qo'yish so'rovi. Shu nom bilan qayta yuborilsa, baholar yangilanadi.
 *
 * @param title    imtihon nomi (masalan, "Oraliq nazorat")
 * @param maxScore eng yuqori ball
 * @param weight   o'rtacha bahodagi vazni (berilmasa 1)
 * @param records  o'quvchilar baholari (1 dan 200 gacha)
 */
public record ExamGradesRequest(
        @NotBlank(message = "Imtihon nomi kiritilishi shart")
        @Size(max = 200, message = "Imtihon nomi 200 belgidan oshmasligi kerak")
        String title,

        @NotNull(message = "Maksimal ball kiritilishi shart")
        @DecimalMin(value = "0.01", message = "Maksimal ball 0 dan katta bo'lishi kerak")
        @DecimalMax(value = "1000.00", message = "Maksimal ball 1000 dan oshmasligi kerak")
        @Digits(integer = 4, fraction = 2, message = "Ball formati noto'g'ri")
        BigDecimal maxScore,

        @DecimalMin(value = "0.01", message = "Vazn 0 dan katta bo'lishi kerak")
        @DecimalMax(value = "10.00", message = "Vazn 10 dan oshmasligi kerak")
        @Digits(integer = 2, fraction = 2, message = "Vazn formati noto'g'ri")
        BigDecimal weight,

        @NotEmpty(message = "Kamida bitta baho kiritilishi shart")
        @Size(max = 200, message = "Bir so'rovda 200 tadan ko'p baho yuborib bo'lmaydi")
        @Valid
        List<ExamGradeMark> records
) {
}