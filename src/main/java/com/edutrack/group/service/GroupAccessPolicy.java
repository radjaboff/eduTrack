package com.edutrack.group.service;

import com.edutrack.common.exception.ResourceNotFoundException;
import com.edutrack.enrollment.service.EnrollmentQueryService;
import com.edutrack.group.domain.StudyGroup;
import com.edutrack.user.domain.Role;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** Guruh ma'lumotlarini (materiallar, vazifalar) kim ko'ra olishini belgilovchi yagona qoida. */
@Component
@RequiredArgsConstructor
public class GroupAccessPolicy {

    /** Guruhlar servisi (markaz ichida topish va o'qituvchi cheklovi uchun) */
    private final GroupService groupService;

    /** O'quvchi guruh a'zosi ekanini tekshiruvchi (faqat o'qish) servis */
    private final EnrollmentQueryService enrollmentQueryService;

    /**
     * Guruhni topadi va ko'ruvchining huquqini tekshiradi: ADMIN hammasini, TEACHER faqat o'z guruhini,
     * STUDENT faqat faol a'zo bo'lgan guruhini ko'radi. Boshqa hollarda 404 (guruh mavjudligi oshkor bo'lmasligi uchun).
     */
    public StudyGroup requireAccess(Long groupId, Role viewerRole, Long viewerId) {
        if (viewerRole != Role.ADMIN && viewerRole != Role.TEACHER && viewerRole != Role.STUDENT) {
            throw new ResourceNotFoundException("Guruh", groupId);
        }
        StudyGroup group = groupService.requireVisible(groupId, viewerRole == Role.TEACHER ? viewerId : null);
        if (viewerRole == Role.STUDENT && !enrollmentQueryService.isActiveStudent(groupId, viewerId)) {
            throw new ResourceNotFoundException("Guruh", groupId);
        }
        return group;
    }
}