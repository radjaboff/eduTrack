package com.edutrack.common.web;

import com.edutrack.common.exception.AppException;
import com.edutrack.common.exception.ErrorCode;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.util.Set;

/**
 * Saralash maydonlarini oq ro'yxat (whitelist) bilan tekshiradi.
 * Bu parol hash'i kabi yashirin maydonlar bo'yicha saralashni va 500 xatosini oldini oladi.
 */
public final class SortValidator {

    /** Util sinf, obyekt yaratilmaydi */
    private SortValidator() {
    }

    /** So'ralgan saralash maydonlari ruxsat etilganlar ichida bo'lmasa 400 xatosini tashlaydi */
    public static void validate(Pageable pageable, Set<String> allowedProperties) {
        for (Sort.Order order : pageable.getSort()) {
            if (!allowedProperties.contains(order.getProperty())) {
                throw new AppException(ErrorCode.VALIDATION_ERROR,
                        "Saralash maydoni ruxsat etilmagan: " + order.getProperty());
            }
        }
    }
}