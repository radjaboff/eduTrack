package com.edutrack.center.dto;

import com.edutrack.center.domain.Feature;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.Map;

/**
 * Modullarni yoqish/o'chirish so'rovi. Faqat o'zgaradigan modullarni yuborish yetarli.
 * Misol: {"features": {"MATERIALS": false, "GRADES": true}}
 *
 * @param features modul nomi va yangi holati juftliklari
 */
public record UpdateFeaturesRequest(
        @NotEmpty(message = "Kamida bitta modul ko'rsatilishi shart")
        Map<Feature, @NotNull(message = "Modul holati true yoki false bo'lishi kerak") Boolean> features
) {
}