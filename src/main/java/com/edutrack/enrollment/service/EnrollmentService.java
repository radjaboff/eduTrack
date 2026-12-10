package com.edutrack.enrollment.service;

import com.edutrack.common.exception.BusinessRuleException;
import com.edutrack.common.exception.ErrorCode;
import com.edutrack.common.exception.ResourceNotFoundException;
import com.edutrack.common.tenant.TenantScope;
import com.edutrack.enrollment.domain.Enrollment;
import com.edutrack.enrollment.domain.EnrollmentStatus;
import com.edutrack.enrollment.dto.EnrollmentRequest;
import com.edutrack.enrollment.dto.EnrollmentResponse;
import com.edutrack.enrollment.repository.EnrollmentRepository;
import com.edutrack.group.domain.GroupStatus;
import com.edutrack.group.domain.StudyGroup;
import com.edutrack.group.service.GroupService;
import com.edutrack.user.domain.Role;
import com.edutrack.user.domain.User;
import com.edutrack.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

/**
 * O'quvchilarni guruhga yozish, chiqarish va ko'chirish.
 * Sig'im tekshiruvi guruh qatorini qulflab bajariladi, shuning uchun parallel so'rovlar ham sig'imni buza olmaydi.
 */
@Service
@RequiredArgsConstructor
public class EnrollmentService {

    /** Yozilishlar ombori */
    private final EnrollmentRepository enrollmentRepository;

    /** Guruhlar servisi (qulflash va ko'rinish tekshiruvi uchun) */
    private final GroupService groupService;

    /** Foydalanuvchilar servisi (o'quvchini tekshirish uchun) */
    private final UserService userService;

    /** Joriy markaz id'sini beruvchi yordamchi */
    private final TenantScope tenantScope;

    /** O'quvchini guruhga yozadi */
    @Transactional
    public EnrollmentResponse enroll(EnrollmentRequest request) {
        Long centerId = tenantScope.requireCenterId();
        // 1) Guruh qatorini qulflaymiz: shu tranzaksiya tugaguncha boshqalar shu guruhga yoza olmaydi
        StudyGroup group = groupService.lockForEnrollment(request.groupId());
        User student = userService.requireActiveInCenterWithRole(request.studentId(), Role.STUDENT);
        // 2) Qulf ostida tekshirib, yozamiz
        return EnrollmentResponse.from(addToLockedGroup(centerId, group, student));
    }

    /** O'quvchini guruhdan chiqaradi (yozuv o'chmaydi, LEFT holatiga o'tadi) */
    @Transactional
    public void leave(Long enrollmentId) {
        Enrollment enrollment = findInCenter(enrollmentId);
        if (enrollment.getStatus() != EnrollmentStatus.ACTIVE) {
            throw new BusinessRuleException(ErrorCode.CONFLICT, "O'quvchi bu guruhdan allaqachon chiqarilgan");
        }
        enrollment.setStatus(EnrollmentStatus.LEFT);
        enrollment.setLeftAt(Instant.now());
    }

    /** O'quvchini boshqa guruhga ko'chiradi: eski yozuv LEFT bo'ladi, yangi guruhda yangi yozuv ochiladi */
    @Transactional
    public EnrollmentResponse transfer(Long enrollmentId, Long targetGroupId) {
        Long centerId = tenantScope.requireCenterId();
        Enrollment current = findInCenter(enrollmentId);
        if (current.getStatus() != EnrollmentStatus.ACTIVE) {
            throw new BusinessRuleException(ErrorCode.CONFLICT, "Faol bo'lmagan yozilishni ko'chirib bo'lmaydi");
        }
        if (current.getGroup().getId().equals(targetGroupId)) {
            throw new BusinessRuleException(ErrorCode.CONFLICT, "O'quvchi allaqachon shu guruhda");
        }
        // Faqat yangi guruhni qulflaymiz (eski guruhdan chiqarish sig'imni oshirmaydi, shuning uchun qulf shart emas)
        StudyGroup target = groupService.lockForEnrollment(targetGroupId);
        Enrollment moved = addToLockedGroup(centerId, target, current.getStudent());
        current.setStatus(EnrollmentStatus.LEFT);
        current.setLeftAt(Instant.now());
        return EnrollmentResponse.from(moved);
    }

    /** Guruhdagi faol o'quvchilar ro'yxati; o'qituvchi faqat o'z guruhini ko'ra oladi */
    @Transactional(readOnly = true)
    public List<EnrollmentResponse> listGroupStudents(Long groupId, Long restrictToTeacherId) {
        groupService.requireVisible(groupId, restrictToTeacherId);
        return enrollmentRepository
                .findByGroupWithStudent(groupId, tenantScope.requireCenterId(), EnrollmentStatus.ACTIVE).stream()
                .map(EnrollmentResponse::from)
                .toList();
    }

    /** Qulflangan guruhga o'quvchini qo'shadi: holat, takror yozilish va sig'imni tekshiradi */
    private Enrollment addToLockedGroup(Long centerId, StudyGroup group, User student) {
        if (group.getStatus() != GroupStatus.ACTIVE) {
            throw new BusinessRuleException(ErrorCode.CONFLICT, "Guruh faol emas, o'quvchi yozib bo'lmaydi");
        }
        if (enrollmentRepository.existsByGroup_IdAndStudent_IdAndStatus(
                group.getId(), student.getId(), EnrollmentStatus.ACTIVE)) {
            throw new BusinessRuleException(ErrorCode.ALREADY_ENROLLED, "O'quvchi bu guruhga allaqachon yozilgan");
        }
        long enrolled = enrollmentRepository.countByGroup_IdAndStatus(group.getId(), EnrollmentStatus.ACTIVE);
        if (enrolled >= group.getMaxStudents()) {
            throw new BusinessRuleException(ErrorCode.GROUP_CAPACITY_EXCEEDED,
                    "Guruh to'lgan: " + enrolled + "/" + group.getMaxStudents());
        }
        return enrollmentRepository.save(Enrollment.builder()
                .centerId(centerId)
                .group(group)
                .student(student)
                .status(EnrollmentStatus.ACTIVE)
                .build());
    }

    /** Yozilishni faqat joriy markaz ichidan topadi, yo'q bo'lsa 404 tashlaydi */
    private Enrollment findInCenter(Long id) {
        return enrollmentRepository.findByIdAndCenterId(id, tenantScope.requireCenterId())
                .orElseThrow(() -> new ResourceNotFoundException("Yozilish", id));
    }
}