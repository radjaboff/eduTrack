package com.edutrack.center.feature;

import com.edutrack.center.service.CenterFeatureService;
import com.edutrack.common.exception.AppException;
import com.edutrack.common.exception.ErrorCode;
import com.edutrack.common.tenant.TenantContext;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;

/** Controller metodi chaqirilishidan oldin @RequiresFeature bo'yicha modul yoqilganini tekshiradi. */
@Component
@RequiredArgsConstructor
public class FeatureInterceptor implements HandlerInterceptor {

    /** Markazda yoqilgan modullarni beruvchi servis (keshlangan) */
    private final CenterFeatureService featureService;

    /** Har so'rovda controller'dan oldin chaqiriladi; modul o'chiq bo'lsa xato tashlaydi */
    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        if (!(handler instanceof HandlerMethod handlerMethod)) {
            return true;
        }
        // Avval metoddagi, bo'lmasa sinfdagi annotatsiyani qidiramiz
        RequiresFeature annotation = handlerMethod.getMethodAnnotation(RequiresFeature.class);
        if (annotation == null) {
            annotation = handlerMethod.getBeanType().getAnnotation(RequiresFeature.class);
        }
        if (annotation == null) {
            return true;
        }
        Long centerId = TenantContext.getCenterId();
        if (centerId == null) {
            // Markazga bog'lanmagan foydalanuvchi (SUPER_ADMIN) uchun modul cheklovi yo'q
            return true;
        }
        if (!featureService.getEnabledFeatures(centerId).contains(annotation.value())) {
            throw new AppException(ErrorCode.FEATURE_DISABLED,
                    "Bu modul markazingiz uchun yoqilmagan: " + annotation.value());
        }
        return true;
    }
}