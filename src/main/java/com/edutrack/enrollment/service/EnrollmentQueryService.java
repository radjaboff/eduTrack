package com.edutrack.enrollment.service;

import com.edutrack.common.tenant.TenantScope;
import com.edutrack.enrollment.domain.Enrollment;
import com.edutrack.enrollment.domain.EnrollmentStatus;
import com.edutrack.enrollment.repository.EnrollmentRepository;
import com.edutrack.enrollment.repository.EnrollmentSpan;
import com.edutrack.enrollment.repository.GroupEnrollmentCount;
import com.edutrack.user.domain.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Yozilishlar bo'yicha faqat o'qish amallari (Interface Segregation: boshqa modullar faqat shuni ko'radi). */
@Service
@RequiredArgsConstructor
public class EnrollmentQueryService {

    /** Yozilishlar ombori */
    private final EnrollmentRepository enrollmentRepository;

    /** Joriy markaz id'sini beruvchi yordamchi */
    private final TenantScope tenantScope;

    /** Guruhdagi faol o'quvchilar soni */
    @Transactional(readOnly = true)
    public long countActive(Long groupId) {
        return enrollmentRepository.countByGroup_IdAndStatus(groupId, EnrollmentStatus.ACTIVE);
    }

    /** Bir nechta guruhdagi faol o'quvchilar sonini bitta so'rovda qaytaradi (guruh id'si -> son) */
    @Transactional(readOnly = true)
    public Map<Long, Long> countActiveByGroupIds(Collection<Long> groupIds) {
        if (groupIds.isEmpty()) {
            // Bo'sh IN () so'rovi xato beradi, shuning uchun darhol bo'sh natija qaytaramiz
            return Map.of();
        }
        return enrollmentRepository.countByGroupIds(groupIds, EnrollmentStatus.ACTIVE).stream()
                .collect(Collectors.toMap(GroupEnrollmentCount::getGroupId, GroupEnrollmentCount::getTotal));
    }

    /** Guruhning faol o'quvchilari (entity sifatida); boshqa modullar (davomat, baho) uchun */
    @Transactional(readOnly = true)
    public List<User> findActiveStudents(Long groupId) {
        return enrollmentRepository
                .findByGroupWithStudent(groupId, tenantScope.requireCenterId(), EnrollmentStatus.ACTIVE).stream()
                .map(Enrollment::getStudent)
                .toList();
    }

    /** O'quvchi shu guruhda hozir faol yozilganmi */
    @Transactional(readOnly = true)
    public boolean isActiveStudent(Long groupId, Long studentId) {
        return enrollmentRepository.existsByGroup_IdAndStudent_IdAndStatus(groupId, studentId, EnrollmentStatus.ACTIVE);
    }

    /** O'quvchi shu guruhga hech bo'lmaganda bir marta yozilganmi (chiqqan bo'lsa ham) */
    @Transactional(readOnly = true)
    public boolean hasEverEnrolled(Long studentId, Long groupId) {
        return enrollmentRepository.existsByGroup_IdAndStudent_Id(groupId, studentId);
    }

    /** Bitta o'quvchining guruhlar bo'yicha yozilish davrlari (qarz hisobi uchun) */
    @Transactional(readOnly = true)
    public List<EnrollmentSpanView> findSpansByStudent(Long studentId) {
        return toViews(enrollmentRepository.findSpansByStudent(
                tenantScope.requireCenterId(), studentId, EnrollmentStatus.ACTIVE));
    }

    /** Markazdagi yozilish davrlari; guruh berilsa faqat shu guruh bo'yicha (qarzdorlar ro'yxati uchun) */
    @Transactional(readOnly = true)
    public List<EnrollmentSpanView> findSpansByCenter(Long groupIdOrNull) {
        Long centerId = tenantScope.requireCenterId();
        List<EnrollmentSpan> spans = groupIdOrNull == null
                ? enrollmentRepository.findSpansByCenter(centerId, EnrollmentStatus.ACTIVE)
                : enrollmentRepository.findSpansByCenterAndGroup(centerId, groupIdOrNull, EnrollmentStatus.ACTIVE);
        return toViews(spans);
    }

    /** Proyeksiyalarni ochiq (repository'ga bog'liq bo'lmagan) obyektlarga aylantiradi */
    private List<EnrollmentSpanView> toViews(List<EnrollmentSpan> spans) {
        return spans.stream()
                .map(s -> new EnrollmentSpanView(s.getStudentId(), s.getGroupId(), s.getFirstEnrolledAt(),
                        s.getLastLeftAt(), s.getActiveCount() != null && s.getActiveCount() > 0))
                .toList();
    }

    /** O'quvchi hozir faol yozilgan guruhlar id'lari */
    @Transactional(readOnly = true)
    public List<Long> findActiveGroupIds(Long studentId) {
        return enrollmentRepository.findGroupIdsByStudent(
                studentId, tenantScope.requireCenterId(), EnrollmentStatus.ACTIVE);
    }


    /** Berilgan guruhlardagi faol o'quvchilar soni (bir o'quvchi bir marta sanaladi) */
    @Transactional(readOnly = true)
    public long countDistinctActiveStudents(Collection<Long> groupIds) {
        if (groupIds.isEmpty()) {
            return 0;
        }
        return enrollmentRepository.countDistinctStudents(groupIds, tenantScope.requireCenterId(), EnrollmentStatus.ACTIVE);
    }
}