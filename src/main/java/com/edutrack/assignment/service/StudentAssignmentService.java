package com.edutrack.assignment.service;

import com.edutrack.assignment.domain.Assignment;
import com.edutrack.assignment.domain.StudentAssignmentStatus;
import com.edutrack.assignment.domain.Submission;
import com.edutrack.assignment.dto.StudentAssignmentResponse;
import com.edutrack.assignment.repository.AssignmentRepository;
import com.edutrack.assignment.repository.SubmissionRepository;
import com.edutrack.common.response.PageResponse;
import com.edutrack.common.tenant.TenantScope;
import com.edutrack.common.web.SortValidator;
import com.edutrack.enrollment.service.EnrollmentQueryService;
import com.edutrack.user.domain.Role;
import com.edutrack.user.service.StudentAccessPolicy;
import com.edutrack.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/** O'quvchining vazifalari: barcha faol guruhlari bo'yicha, topshirish holati bilan. */
@Service
@RequiredArgsConstructor
public class StudentAssignmentService {

    /** Saralash mumkin bo'lgan maydonlar */
    private static final Set<String> SORTABLE_FIELDS = Set.of("deadline", "title");

    /** Vazifalar ombori */
    private final AssignmentRepository assignmentRepository;

    /** Topshirishlar ombori */
    private final SubmissionRepository submissionRepository;

    /** O'quvchining faol guruhlarini beruvchi (faqat o'qish) servis */
    private final EnrollmentQueryService enrollmentQueryService;

    /** Foydalanuvchilar servisi (o'quvchini tekshirish uchun) */
    private final UserService userService;

    /** O'quvchi ma'lumotini ko'rish huquqini tekshiruvchi siyosat */
    private final StudentAccessPolicy studentAccessPolicy;

    /** Joriy markaz id'sini beruvchi yordamchi */
    private final TenantScope tenantScope;

    /** Vazifalar ro'yxati: guruh va holat bo'yicha filtr, muddat yoki sarlavha bo'yicha saralash, sahifalash */
    @Transactional(readOnly = true)
    public PageResponse<StudentAssignmentResponse> list(Long studentId, Long groupId, StudentAssignmentStatus status,
                                                        Role viewerRole, Long viewerId, Pageable pageable) {
        Long centerId = tenantScope.requireCenterId();
        SortValidator.validate(pageable, SORTABLE_FIELDS);
        userService.requireStudentInCenter(studentId);
        studentAccessPolicy.authorize(centerId, studentId, viewerRole, viewerId);

        // O'quvchining faol guruhlari (so'ralgan guruh shular orasida bo'lmasa natija bo'sh)
        List<Long> groupIds = enrollmentQueryService.findActiveGroupIds(studentId);
        if (groupId != null) {
            groupIds = groupIds.stream().filter(groupId::equals).toList();
        }
        if (groupIds.isEmpty()) {
            return PageResponse.from(new PageImpl<>(List.of(), pageable, 0));
        }
        List<Assignment> assignments = assignmentRepository.findByGroup_IdInAndCenterId(groupIds, centerId);
        // O'quvchining shu vazifalar bo'yicha topshirishlari (vazifa id'si -> topshirish)
        Map<Long, Submission> submissions = assignments.isEmpty() ? Map.of()
                : submissionRepository.findByStudent_IdAndAssignment_IdIn(
                        studentId, assignments.stream().map(Assignment::getId).toList()).stream()
                .collect(Collectors.toMap(s -> s.getAssignment().getId(), Function.identity()));

        List<StudentAssignmentResponse> items = assignments.stream()
                .map(a -> toResponse(a, submissions.get(a.getId())))
                .filter(item -> status == null || item.status() == status)
                .sorted(comparatorFor(pageable))
                .toList();

        // Qo'lda sahifalash
        int fromIndex = (int) Math.min(pageable.getOffset(), items.size());
        int toIndex = Math.min(fromIndex + pageable.getPageSize(), items.size());
        return PageResponse.from(new PageImpl<>(items.subList(fromIndex, toIndex), pageable, items.size()));
    }

    /** Vazifa va (bo'lsa) topshirishdan javob qatorini yasaydi */
    private StudentAssignmentResponse toResponse(Assignment assignment, Submission submission) {
        StudentAssignmentStatus itemStatus = submission == null ? StudentAssignmentStatus.PENDING
                : submission.isGraded() ? StudentAssignmentStatus.GRADED : StudentAssignmentStatus.SUBMITTED;
        StudentAssignmentResponse.SubmissionBrief brief = submission == null ? null
                : new StudentAssignmentResponse.SubmissionBrief(submission.getId(), submission.isLate(),
                submission.isGraded(), submission.getSubmittedAt(), submission.getScore());
        return new StudentAssignmentResponse(assignment.getId(), assignment.getTitle(), assignment.getGroup().getId(),
                assignment.getGroup().getName(), assignment.getDeadline(),
                Instant.now().isAfter(assignment.getDeadline()), assignment.getMaxScore(), assignment.getWeight(),
                itemStatus, brief);
    }

    /** So'ralgan saralash bo'yicha taqqoslagich (standart: muddat o'sish tartibida) */
    private Comparator<StudentAssignmentResponse> comparatorFor(Pageable pageable) {
        Sort.Order order = pageable.getSort().stream().findFirst().orElse(Sort.Order.asc("deadline"));
        Comparator<StudentAssignmentResponse> comparator = "title".equals(order.getProperty())
                ? Comparator.comparing(StudentAssignmentResponse::title, String.CASE_INSENSITIVE_ORDER)
                : Comparator.comparing(StudentAssignmentResponse::deadline);
        return order.isDescending() ? comparator.reversed() : comparator;
    }
}