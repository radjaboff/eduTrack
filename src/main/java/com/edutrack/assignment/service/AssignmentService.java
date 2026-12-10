package com.edutrack.assignment.service;

import com.edutrack.assignment.domain.Assignment;
import com.edutrack.assignment.dto.AssignmentResponse;
import com.edutrack.assignment.dto.CreateAssignmentRequest;
import com.edutrack.assignment.repository.AssignmentRepository;
import com.edutrack.common.exception.BusinessRuleException;
import com.edutrack.common.exception.ErrorCode;
import com.edutrack.common.exception.ResourceNotFoundException;
import com.edutrack.common.response.PageResponse;
import com.edutrack.common.tenant.TenantScope;
import com.edutrack.common.web.SortValidator;
import com.edutrack.enrollment.service.EnrollmentQueryService;
import com.edutrack.group.domain.GroupStatus;
import com.edutrack.group.domain.StudyGroup;
import com.edutrack.group.service.GroupService;
import com.edutrack.user.domain.Role;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Set;

/** Vazifalarni boshqarish. Barcha amallar faqat joriy markaz ichida. */
@Service
@RequiredArgsConstructor
public class AssignmentService {

    /** Ro'yxatni saralash mumkin bo'lgan maydonlar */
    private static final Set<String> SORTABLE_FIELDS = Set.of("id", "title", "deadline", "createdAt");

    /** Vazifalar ombori */
    private final AssignmentRepository assignmentRepository;

    /** Guruhlar servisi (guruh ko'rinishini tekshirish uchun) */
    private final GroupService groupService;

    /** O'quvchi guruh a'zosi ekanini tekshiruvchi (faqat o'qish) servis */
    private final EnrollmentQueryService enrollmentQueryService;

    /** Joriy markaz id'sini beruvchi yordamchi */
    private final TenantScope tenantScope;

    /** Guruhga yangi vazifa beradi; o'qituvchi faqat o'z guruhiga bera oladi */
    @Transactional
    public AssignmentResponse create(Long groupId, CreateAssignmentRequest request, Long teacherId) {
        StudyGroup group = groupService.requireVisible(groupId, teacherId);
        if (group.getStatus() != GroupStatus.ACTIVE) {
            throw new BusinessRuleException(ErrorCode.CONFLICT, "Tugagan guruhga vazifa berib bo'lmaydi");
        }
        Assignment assignment = Assignment.builder()
                .centerId(tenantScope.requireCenterId())
                .group(group)
                .title(request.title())
                .description(request.description())
                .deadline(request.deadline())
                .maxScore(request.maxScore())
                // Vazn berilmasa standart 1
                .weight(request.weight() == null ? BigDecimal.ONE : request.weight())
                .build();
        return AssignmentResponse.from(assignmentRepository.save(assignment));
    }

    /** Guruh vazifalari ro'yxati; ko'ruvchining guruhga huquqi tekshiriladi */
    @Transactional(readOnly = true)
    public PageResponse<AssignmentResponse> list(Long groupId, Role viewerRole, Long viewerId, Pageable pageable) {
        SortValidator.validate(pageable, SORTABLE_FIELDS);
        requireGroupAccess(groupId, viewerRole, viewerId);
        Page<AssignmentResponse> page = assignmentRepository
                .findByGroup_IdAndCenterId(groupId, tenantScope.requireCenterId(), pageable)
                .map(AssignmentResponse::from);
        return PageResponse.from(page);
    }

    /** Bitta vazifa; ko'ruvchining huquqi tekshiriladi */
    @Transactional(readOnly = true)
    public AssignmentResponse getById(Long assignmentId, Role viewerRole, Long viewerId) {
        return AssignmentResponse.from(requireAssignment(assignmentId, viewerRole, viewerId));
    }

    /**
     * Boshqa modullar uchun: vazifani topadi va ko'ruvchining guruhga huquqini tekshiradi.
     * Huquqi yo'q bo'lsa ham 404 qaytadi (vazifa mavjudligi oshkor bo'lmasligi uchun).
     */
    @Transactional(readOnly = true)
    public Assignment requireAssignment(Long assignmentId, Role viewerRole, Long viewerId) {
        Assignment assignment = assignmentRepository.findByIdAndCenterId(assignmentId, tenantScope.requireCenterId())
                .orElseThrow(() -> new ResourceNotFoundException("Vazifa", assignmentId));
        if (!canAccessGroup(assignment.getGroup(), viewerRole, viewerId)) {
            throw new ResourceNotFoundException("Vazifa", assignmentId);
        }
        return assignment;
    }

    /** Guruhga kirish huquqini tekshiradi: ADMIN hammasiga, TEACHER o'z guruhiga, STUDENT faol a'zo bo'lgan guruhiga */
    private void requireGroupAccess(Long groupId, Role viewerRole, Long viewerId) {
        StudyGroup group = groupService.requireVisible(groupId, viewerRole == Role.TEACHER ? viewerId : null);
        if (!canAccessGroup(group, viewerRole, viewerId)) {
            throw new ResourceNotFoundException("Guruh", groupId);
        }
    }

    /** Ko'ruvchi bu guruh vazifalarini ko'ra oladimi */
    private boolean canAccessGroup(StudyGroup group, Role viewerRole, Long viewerId) {
        return switch (viewerRole) {
            case ADMIN -> true;
            case TEACHER -> group.getTeacher().getId().equals(viewerId);
            case STUDENT -> enrollmentQueryService.isActiveStudent(group.getId(), viewerId);
            default -> false;
        };
    }
}
