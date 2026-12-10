package com.edutrack.common.tenant;

import com.edutrack.common.exception.AppException;
import com.edutrack.common.exception.ErrorCode;
import org.springframework.stereotype.Component;

/** Joriy so'rovning markaz id'sini xavfsiz olish uchun yordamchi (servislar shu orqali ishlaydi). */
@Component
public class TenantScope {

    /** Joriy foydalanuvchining markaz id'sini qaytaradi; markazga bog'lanmagan bo'lsa (SUPER_ADMIN) 403 tashlaydi */
    public Long requireCenterId() {
        Long centerId = TenantContext.getCenterId();
        if (centerId == null) {
            throw new AppException(ErrorCode.ACCESS_DENIED, "Bu amal faqat markaz foydalanuvchilari uchun");
        }
        return centerId;
    }
}