package com.edutrack.assignment.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Vazifa yaratish so'rovi.
 *
 * @param title       sarlavha
 * @param description tavsif (ixtiyoriy)
 * @param deadline    topshirish muddati (kelajakda, masalan 2027-03-01T10:00:00Z)
 * @param maxScore    eng yuqori ball (0.01 - 1000)
 * @param weight      o'rtacha bahodagi vazni (0.01 - 10, berilmasa 1)
 */
public record CreateAssignmentRequest(
        @NotBlank(message = "Sarlavha kiritilishi shart")
        @Size(max = 200, message = "Sarlavha 200 belgidan oshmasligi kerak")
        String title,

        @Size(max = 4000, message = "Tavsif 4000 belgidan oshmasligi kerak")
        String description,

        @NotNull(message = "Muddat kiritilishi shart")
        @Future(message = "Muddat kelajakda bo'lishi kerak")
        Instant deadline,

        @NotNull(message = "Maksimal ball kiritilishi shart")
        @DecimalMin(value = "0.01", message = "Maksimal ball 0 dan katta bo'lishi kerak")
        @DecimalMax(value = "1000.00", message = "Maksimal ball 1000 dan oshmasligi kerak")
        @Digits(integer = 4, fraction = 2, message = "Ball formati noto'g'ri")
        BigDecimal maxScore,

        @DecimalMin(value = "0.01", message = "Vazn 0 dan katta bo'lishi kerak")
        @DecimalMax(value = "10.00", message = "Vazn 10 dan oshmasligi kerak")
        @Digits(integer = 2, fraction = 2, message = "Vazn formati noto'g'ri")
        BigDecimal weight
) {
}