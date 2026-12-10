package com.edutrack.user.service;

import com.edutrack.center.domain.Feature;
import com.edutrack.center.service.CenterFeatureService;
import com.edutrack.common.exception.AppException;
import com.edutrack.common.exception.ErrorCode;
import com.edutrack.common.exception.ResourceNotFoundException;
import com.edutrack.user.domain.Role;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** O'quvchi ma'lumotlarini (davomat, baho) kim ko'rishi mumkinligini belgilovchi yagona qoida. */
@Component
@RequiredArgsConstructor
public class StudentAccessPolicy {

    /** Ota-ona va o'quvchi bog'lanishini tekshiruvchi servis */
    private final ParentStudentService parentStudentService;

    /** Markaz modullari servisi (PARENT_PORTAL yoqilganini tekshirish uchun) */
    private final CenterFeatureService centerFeatureService;

    /**
     * Ko'ruvchining huquqini tekshiradi. Huquqi bo'lmasa xato tashlaydi. O'qituvchi bo'lsa uning id'sini
     * (yozuvlarni faqat o'z guruhlariga cheklash uchun), aks holda null qaytaradi.
     */
    public Long authorize(Long centerId, Long studentId, Role viewerRole, Long viewerId) {
        if (viewerRole == Role.STUDENT) {
            if (!viewerId.equals(studentId)) {
                throw new ResourceNotFoundException("O'quvchi", studentId);
            }
            return null;
        }
        if (viewerRole == Role.PARENT) {
            if (!parentStudentService.isLinked(viewerId, studentId)) {
                throw new ResourceNotFoundException("O'quvchi", studentId);
            }
            if (!centerFeatureService.getEnabledFeatures(centerId).contains(Feature.PARENT_PORTAL)) {
                throw new AppException(ErrorCode.FEATURE_DISABLED, "Ota-ona kabineti markazingiz uchun yoqilmagan");
            }
            return null;
        }
        if (viewerRole == Role.TEACHER) {
            return viewerId;
        }
        // ADMIN: cheklov yo'q
        return null;
    }
}