package com.edutrack.center.service;

import com.edutrack.center.domain.CenterFeature;
import com.edutrack.center.domain.Feature;
import com.edutrack.center.dto.FeatureStateResponse;
import com.edutrack.center.repository.CenterFeatureRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Markaz modullarini (feature flag) boshqarish va tekshirish. */
@Service
@RequiredArgsConstructor
public class CenterFeatureService {

    /** Modul yozuvlari ombori */
    private final CenterFeatureRepository featureRepository;

    /** Yangi markaz uchun barcha modullarni yoqilgan holda yaratadi */
    @Transactional
    public void createDefaults(Long centerId) {
        List<CenterFeature> rows = Arrays.stream(Feature.values())
                .map(feature -> CenterFeature.builder()
                        .centerId(centerId)
                        .feature(feature)
                        .enabled(true)
                        .build())
                .toList();
        featureRepository.saveAll(rows);
    }

    /** Barcha modullar va ularning holatini qaytaradi (bazada yozuvi yo'q modul yoqilgan hisoblanadi) */
    @Transactional(readOnly = true)
    public List<FeatureStateResponse> getFeatureStates(Long centerId) {
        Map<Feature, Boolean> saved = featureRepository.findByCenterId(centerId).stream()
                .collect(Collectors.toMap(CenterFeature::getFeature, CenterFeature::isEnabled));
        return Arrays.stream(Feature.values())
                .map(feature -> new FeatureStateResponse(feature, saved.getOrDefault(feature, true)))
                .toList();
    }

    /** Markazda yoqilgan modullar to'plami; natija keshlanadi (har so'rovda bazaga bormaslik uchun) */
    @Cacheable(cacheNames = "centerFeatures", key = "#centerId")
    @Transactional(readOnly = true)
    public Set<Feature> getEnabledFeatures(Long centerId) {
        return getFeatureStates(centerId).stream()
                .filter(FeatureStateResponse::enabled)
                .map(FeatureStateResponse::feature)
                .collect(Collectors.toCollection(() -> EnumSet.noneOf(Feature.class)));
    }

    /** Modullarni yoqadi/o'chiradi va markazning keshini tozalaydi */
    @CacheEvict(cacheNames = "centerFeatures", key = "#centerId")
    @Transactional
    public List<FeatureStateResponse> updateFeatures(Long centerId, Map<Feature, Boolean> changes) {
        // Mavjud yozuvlarni modul nomi bo'yicha tez topish uchun xaritaga yig'amiz
        Map<Feature, CenterFeature> existing = featureRepository.findByCenterId(centerId).stream()
                .collect(Collectors.toMap(CenterFeature::getFeature, Function.identity()));
        changes.forEach((feature, enabled) -> {
            CenterFeature row = existing.get(feature);
            if (row == null) {
                // Yozuv hali yo'q (yangi modul qo'shilgan bo'lishi mumkin): yangisini yaratamiz
                row = CenterFeature.builder().centerId(centerId).feature(feature).enabled(enabled).build();
            } else {
                row.setEnabled(enabled);
            }
            featureRepository.save(row);
        });
        return getFeatureStates(centerId);
    }
}