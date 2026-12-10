package com.edutrack.center.dto;

import com.edutrack.center.domain.PaymentModel;
import com.edutrack.center.domain.TeacherSalaryModel;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;

/**
 * Markaz sozlamalarini yangilash so'rovi.
 *
 * @param paymentModel         to'lov turi
 * @param teacherSalaryModel   o'qituvchi oyligi modeli
 * @param lessonDurationMinutes dars davomiyligi (daqiqada, 30-300)
 * @param currency             valyuta kodi (3 ta bosh harf, masalan UZS)
 * @param lateWeight           "kech qoldi" vazni (0.00-1.00)
 */
public record CenterSettingsRequest(
        @NotNull(message = "To'lov turi kiritilishi shart")
        PaymentModel paymentModel,

        @NotNull(message = "Oylik modeli kiritilishi shart")
        TeacherSalaryModel teacherSalaryModel,

        @NotNull(message = "Dars davomiyligi kiritilishi shart")
        @Min(value = 30, message = "Dars davomiyligi kamida 30 daqiqa")
        @Max(value = 300, message = "Dars davomiyligi ko'pi bilan 300 daqiqa")
        Integer lessonDurationMinutes,

        @NotBlank(message = "Valyuta kiritilishi shart")
        @Pattern(regexp = "^[A-Z]{3}$", message = "Valyuta 3 ta bosh harf bo'lishi kerak (masalan UZS)")
        String currency,

        @NotNull(message = "Kech qolish vazni kiritilishi shart")
        @DecimalMin(value = "0.00", message = "Vazn 0 dan kichik bo'lmasligi kerak")
        @DecimalMax(value = "1.00", message = "Vazn 1 dan katta bo'lmasligi kerak")
        BigDecimal lateWeight
) {
}