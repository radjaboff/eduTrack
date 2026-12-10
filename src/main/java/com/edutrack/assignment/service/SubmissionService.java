package com.edutrack.assignment.service;

import com.edutrack.assignment.domain.Assignment;
import com.edutrack.assignment.domain.Submission;
import com.edutrack.assignment.dto.SubmissionResponse;
import com.edutrack.assignment.repository.SubmissionRepository;
import com.edutrack.common.exception.AppException;
import com.edutrack.common.exception.BusinessRuleException;
import com.edutrack.common.exception.ErrorCode;
import com.edutrack.common.exception.ResourceNotFoundException;
import com.edutrack.common.response.PageResponse;
import com.edutrack.common.tenant.TenantScope;
import com.edutrack.common.web.SortValidator;
import com.edutrack.storage.FileDownload;
import com.edutrack.storage.FileStorage;
import com.edutrack.storage.FileUploadService;
import com.edutrack.storage.StoredFile;
import com.edutrack.storage.UploadPolicy;
import com.edutrack.user.domain.Role;
import com.edutrack.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.util.Collection;
import java.util.Set;

/** Vazifaga javob topshirish, ko'rish va faylini yuklab olish. */
@Service
@RequiredArgsConstructor
public class SubmissionService {

    /** Ro'yxatni saralash mumkin bo'lgan maydonlar */
    private static final Set<String> SORTABLE_FIELDS = Set.of("id", "submittedAt", "late", "graded");

    /** Matnli javobning eng katta uzunligi */
    private static final int MAX_TEXT_LENGTH = 4000;

    /** Topshirishlar ombori */
    private final SubmissionRepository submissionRepository;

    /** Vazifalar servisi (vazifa va guruhga huquqni tekshirish uchun) */
    private final AssignmentService assignmentService;

    /** Foydalanuvchilar servisi (o'quvchi entity'sini olish uchun) */
    private final UserService userService;

    /** Faylni tekshirib saqlovchi servis */
    private final FileUploadService fileUploadService;

    /** Fayl saqlash qatlami (yuklab olish uchun) */
    private final FileStorage fileStorage;

    /** Joriy markaz id'sini beruvchi yordamchi */
    private final TenantScope tenantScope;

    /**
     * O'quvchi vazifaga javob topshiradi (matn va/yoki fayl). Birinchi topshirish muddatdan keyin ham mumkin
     * (late=true), qayta topshirish esa faqat muddatgacha va baholanmagan bo'lsa. Berilgan qismlar almashtiriladi.
     */
    @Transactional
    public SubmissionResponse submit(Long assignmentId, Long studentId, String text, MultipartFile file) {
        Long centerId = tenantScope.requireCenterId();
        Assignment assignment = assignmentService.requireAssignment(assignmentId, Role.STUDENT, studentId);
        boolean hasText = text != null && !text.isBlank();
        boolean hasFile = file != null && !file.isEmpty();
        if (!hasText && !hasFile) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Matn yoki fayl yuborilishi shart");
        }
        if (hasText && text.length() > MAX_TEXT_LENGTH) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,
                    "Matn " + MAX_TEXT_LENGTH + " belgidan oshmasligi kerak");
        }
        Instant now = Instant.now();
        boolean late = now.isAfter(assignment.getDeadline());
        Submission submission = submissionRepository.findByAssignment_IdAndStudent_Id(assignmentId, studentId)
                .orElse(null);
        if (submission != null) {
            if (late) {
                throw new BusinessRuleException(ErrorCode.DEADLINE_PASSED,
                        "Muddat o'tgan, qayta topshirib bo'lmaydi");
            }
            if (submission.isGraded()) {
                throw new BusinessRuleException(ErrorCode.CONFLICT, "Baholangan topshirishni o'zgartirib bo'lmaydi");
            }
        } else {
            submission = Submission.builder()
                    .centerId(centerId)
                    .assignment(assignment)
                    .student(userService.requireActiveInCenterWithRole(studentId, Role.STUDENT))
                    .build();
        }
        if (hasText) {
            submission.setTextAnswer(text.trim());
        }
        if (hasFile) {
            // Eski faylni (bo'lsa) almashtiramiz: yangisi saqlanadi, eskisi commit'dan keyin o'chadi
            String oldKey = submission.getFileKey();
            StoredFile stored = fileUploadService.save(file, "center-" + centerId + "/submissions",
                    UploadPolicy.DOCUMENT_EXTENSIONS, UploadPolicy.SUBMISSION_MAX_BYTES);
            fileUploadService.deleteOnRollback(stored.key());
            submission.setFileKey(stored.key());
            submission.setFileName(stored.originalName());
            submission.setFileSize(stored.size());
            if (oldKey != null) {
                fileUploadService.deleteAfterCommit(oldKey);
            }
        }
        submission.setLate(late);
        submission.setSubmittedAt(now);
        return SubmissionResponse.from(submissionRepository.save(submission));
    }

    /** Vazifaning barcha topshirishlari (ADMIN yoki guruhning o'z o'qituvchisi) */
    @Transactional(readOnly = true)
    public PageResponse<SubmissionResponse> listForAssignment(Long assignmentId, Role viewerRole, Long viewerId,
                                                              Pageable pageable) {
        SortValidator.validate(pageable, SORTABLE_FIELDS);
        assignmentService.requireAssignment(assignmentId, viewerRole, viewerId);
        Page<SubmissionResponse> page = submissionRepository
                .findByAssignment_IdAndCenterId(assignmentId, tenantScope.requireCenterId(), pageable)
                .map(SubmissionResponse::from);
        return PageResponse.from(page);
    }

    /** O'quvchining o'z topshirishi */
    @Transactional(readOnly = true)
    public SubmissionResponse mine(Long assignmentId, Long studentId) {
        assignmentService.requireAssignment(assignmentId, Role.STUDENT, studentId);
        Submission submission = submissionRepository.findByAssignment_IdAndStudent_Id(assignmentId, studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Topshirish (vazifa)", assignmentId));
        return SubmissionResponse.from(submission);
    }

    /** Topshirilgan faylni yuklab olish uchun qaytaradi (egasi, guruh o'qituvchisi yoki ADMIN) */
    @Transactional(readOnly = true)
    public FileDownload getFile(Long submissionId, Role viewerRole, Long viewerId) {
        Submission submission = requireSubmission(submissionId, viewerRole, viewerId);
        if (submission.getFileKey() == null) {
            throw new ResourceNotFoundException("Topshirish fayli", submissionId);
        }
        return new FileDownload(fileStorage.load(submission.getFileKey()), submission.getFileName());
    }

    /**
     * Boshqa modullar uchun: topshirishni topadi va ko'ruvchi huquqini tekshiradi
     * (STUDENT faqat o'zinikini, TEACHER faqat o'z guruhiniki, ADMIN hammasini; aks holda 404).
     */
    @Transactional(readOnly = true)
    public Submission requireSubmission(Long submissionId, Role viewerRole, Long viewerId) {
        Submission submission = submissionRepository.findByIdAndCenterId(submissionId, tenantScope.requireCenterId())
                .orElseThrow(() -> new ResourceNotFoundException("Topshirish", submissionId));
        boolean allowed = switch (viewerRole) {
            case ADMIN -> true;
            case TEACHER -> submission.getAssignment().getGroup().getTeacher().getId().equals(viewerId);
            case STUDENT -> submission.getStudent().getId().equals(viewerId);
            default -> false;
        };
        if (!allowed) {
            throw new ResourceNotFoundException("Topshirish", submissionId);
        }
        return submission;
    }


    /** Boshqa modullar uchun: berilgan guruhlardagi tekshirilmagan topshirishlar soni */
    @Transactional(readOnly = true)
    public long countUngraded(Collection<Long> groupIds) {
        if (groupIds.isEmpty()) {
            return 0;
        }
        return submissionRepository.countUngradedInGroups(groupIds, tenantScope.requireCenterId());
    }
}