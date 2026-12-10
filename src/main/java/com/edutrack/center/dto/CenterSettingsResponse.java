package com.edutrack.center.dto;

import com.edutrack.center.domain.CenterSettings;
import com.edutrack.center.domain.PaymentModel;
import com.edutrack.center.domain.TeacherSalaryModel;

import java.math.BigDecimal;

/**
 * Markaz sozlamalari javobi.
 *
 * @param paymentModel          to'lov turi
 * @param teacherSalaryModel    o'qituvchi oyligi modeli
 * @param lessonDurationMinutes dars davomiyligi (daqiqada)
 * @param currency              valyuta kodi
 * @param lateWeight            "kech qoldi" vazni
 */
public record CenterSettingsResponse(PaymentModel paymentModel, TeacherSalaryModel teacherSalaryModel,
                                     int lessonDurationMinutes, String currency, BigDecimal lateWeight) {

    /** Entity'dan javob obyektini yaratadi */
    public static CenterSettingsResponse from(CenterSettings settings) {
        return new CenterSettingsResponse(settings.getPaymentModel(), settings.getTeacherSalaryModel(),
                settings.getLessonDurationMinutes(), settings.getCurrency(), settings.getLateWeight());
    }
}