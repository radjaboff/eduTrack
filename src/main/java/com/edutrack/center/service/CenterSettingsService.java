package com.edutrack.center.service;

import com.edutrack.center.domain.CenterSettings;
import com.edutrack.center.domain.PaymentModel;
import com.edutrack.center.domain.TeacherSalaryModel;
import com.edutrack.center.dto.CenterSettingsRequest;
import com.edutrack.center.dto.CenterSettingsResponse;
import com.edutrack.center.repository.CenterSettingsRepository;
import com.edutrack.common.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

/** Markaz sozlamalari bilan ishlash. */
@Service
@RequiredArgsConstructor
public class CenterSettingsService {

    /** Sozlamalar ombori */
    private final CenterSettingsRepository settingsRepository;

    /** Yangi markaz uchun standart sozlamalarni yaratadi */
    @Transactional
    public void createDefaults(Long centerId) {
        CenterSettings settings = CenterSettings.builder()
                .centerId(centerId)
                .paymentModel(PaymentModel.MONTHLY)
                .teacherSalaryModel(TeacherSalaryModel.PERCENT)
                .lessonDurationMinutes(90)
                .currency("UZS")
                .lateWeight(new BigDecimal("0.50"))
                .build();
        settingsRepository.save(settings);
    }

    /** Markaz sozlamalarini qaytaradi */
    @Transactional(readOnly = true)
    public CenterSettingsResponse get(Long centerId) {
        return CenterSettingsResponse.from(findOrThrow(centerId));
    }

    /** Markaz sozlamalarini yangilaydi */
    @Transactional
    public CenterSettingsResponse update(Long centerId, CenterSettingsRequest request) {
        CenterSettings settings = findOrThrow(centerId);
        settings.setPaymentModel(request.paymentModel());
        settings.setTeacherSalaryModel(request.teacherSalaryModel());
        settings.setLessonDurationMinutes(request.lessonDurationMinutes());
        settings.setCurrency(request.currency());
        settings.setLateWeight(request.lateWeight());
        return CenterSettingsResponse.from(settings);
    }

    /** Sozlamani topadi, yo'q bo'lsa 404 xatosini tashlaydi */
    private CenterSettings findOrThrow(Long centerId) {
        return settingsRepository.findByCenterId(centerId)
                .orElseThrow(() -> new ResourceNotFoundException("Markaz sozlamalari", centerId));
    }
}