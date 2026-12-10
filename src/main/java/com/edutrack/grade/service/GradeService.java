package com.edutrack.grade.service;

import com.edutrack.assignment.domain.Assignment;
import com.edutrack.assignment.domain.Submission;
import com.edutrack.assignment.service.SubmissionService;
import com.edutrack.common.exception.AppException;
import com.edutrack.common.exception.ErrorCode;
import com.edutrack.common.tenant.TenantScope;
import com.edutrack.enrollment.service.EnrollmentQueryService;
import com.edutrack.grade.domain.Grade;
import com.edutrack.grade.domain.GradeKind;
import com.edutrack.grade.dto.ExamGradeMark;
import com.edutrack.grade.dto.ExamGradesRequest;
import com.edutrack.grade.dto.GradeRequest;
import com.edutrack.grade.dto.GradeResponse;
import com.edutrack.grade.dto.StudentGradesResponse;
import com.edutrack.grade.repository.GradeRepository;
import com.edutrack.grade.repository.GradeSpecifications;
import com.edutrack.group.domain.StudyGroup;
import com.edutrack.group.service.GroupService;
import com.edutrack.user.domain.Role;
import com.edutrack.user.domain.User;
import com.edutrack.user.service.StudentAccessPolicy;
import com.edutrack.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Baholash: vazifa topshirishlariga, imtihonlarga va o'quvchining baholarini ko'rish. */
@Service
@RequiredArgsConstructor
public class GradeService {

    /** Baholar ombori */
    private final GradeRepository gradeRepository;

    /** Topshirishlar servisi (topshirishni va o'qituvchi huquqini tekshirish uchun) */
    private final SubmissionService submissionService;

    /** Guruhlar servisi (guruh ko'rinishini tekshirish uchun) */
    private final GroupService groupService;

    /** Guruhning faol o'quvchilarini beruvchi (faqat o'qish) servis */
    private final EnrollmentQueryService enrollmentQueryService;

    /** Foydalanuvchilar servisi (o'quvchini tekshirish uchun) */
    private final UserService userService;

    /** O'quvchi ma'lumotini ko'rish huquqini tekshiruvchi siyosat */
    private final StudentAccessPolicy studentAccessPolicy;

    /** O'rtacha bahoni hisoblash strategiyasi */
    private final GradeCalculator gradeCalculator;

    /** Joriy markaz id'sini beruvchi yordamchi */
    private final TenantScope tenantScope;

    /** Topshirishga baho qo'yadi yoki mavjud bahoni yangilaydi (faqat guruhning o'z o'qituvchisi) */
    @Transactional
    public GradeResponse gradeSubmission(Long submissionId, GradeRequest request, Long teacherId) {
        Long centerId = tenantScope.requireCenterId();
        Submission submission = submissionService.requireSubmission(submissionId, Role.TEACHER, teacherId);
        Assignment assignment = submission.getAssignment();
        requireScoreWithinMax(request.score(), assignment.getMaxScore());
        Grade grade = gradeRepository.findBySubmission_Id(submissionId).orElse(null);
        if (grade == null) {
            // Vazifaning nomi, maksimali va vazni o'sha paytdagi holat sifatida nusxalanadi
            grade = Grade.builder()
                    .centerId(centerId)
                    .group(assignment.getGroup())
                    .student(submission.getStudent())
                    .kind(GradeKind.ASSIGNMENT)
                    .submission(submission)
                    .title(assignment.getTitle())
                    .maxScore(assignment.getMaxScore())
                    .weight(assignment.getWeight())
                    .build();
        }
        grade.setScore(request.score());
        grade.setComment(request.comment());
        grade.setGradedById(teacherId);
        // Baholangan topshirishni o'quvchi endi o'zgartira olmaydi
        submission.setGraded(true);
        // Topshirish javobida ko'rsatish uchun oxirgi ball va izohni nusxalaymiz
        submission.setScore(request.score());
        submission.setGradeComment(request.comment());
        return GradeResponse.from(gradeRepository.save(grade));
    }

    /** Imtihon baholarini ommaviy qo'yadi; shu nom bilan oldin qo'yilgan baholar yangilanadi */
    @Transactional
    public List<GradeResponse> gradeExam(Long groupId, ExamGradesRequest request, Long teacherId) {
        Long centerId = tenantScope.requireCenterId();
        StudyGroup group = groupService.requireVisible(groupId, teacherId);
        String title = request.title().trim();
        BigDecimal weight = request.weight() == null ? BigDecimal.ONE : request.weight();
        // Guruhning faol o'quvchilari (id -> o'quvchi)
        Map<Long, User> activeStudents = enrollmentQueryService.findActiveStudents(groupId).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));
        // Shu nomdagi imtihon uchun mavjud baholar (o'quvchi id -> baho)
        Map<Long, Grade> existing = gradeRepository.findByGroupAndKindAndTitle(groupId, GradeKind.EXAM, title).stream()
                .collect(Collectors.toMap(g -> g.getStudent().getId(), Function.identity()));
        Set<Long> seen = new HashSet<>();
        List<Grade> created = new ArrayList<>();
        List<Grade> touched = new ArrayList<>();
        for (ExamGradeMark mark : request.records()) {
            if (!seen.add(mark.studentId())) {
                throw new AppException(ErrorCode.VALIDATION_ERROR,
                        "O'quvchi so'rovda takrorlangan: id=" + mark.studentId());
            }
            User student = activeStudents.get(mark.studentId());
            if (student == null) {
                throw new AppException(ErrorCode.VALIDATION_ERROR,
                        "O'quvchi bu guruhda faol emas: id=" + mark.studentId());
            }
            requireScoreWithinMax(mark.score(), request.maxScore());
            Grade grade = existing.get(mark.studentId());
            if (grade == null) {
                grade = Grade.builder()
                        .centerId(centerId)
                        .group(group)
                        .student(student)
                        .kind(GradeKind.EXAM)
                        .title(title)
                        .build();
                created.add(grade);
            }
            grade.setScore(mark.score());
            grade.setMaxScore(request.maxScore());
            grade.setWeight(weight);
            grade.setComment(mark.comment());
            grade.setGradedById(teacherId);
            touched.add(grade);
        }
        gradeRepository.saveAll(created);
        return touched.stream().map(GradeResponse::from).toList();
    }

    /**
     * O'quvchining baholari va vaznli o'rtacha bahosi. Ko'ruvchi huquqi: o'quvchi faqat o'zini, ota-ona faqat
     * farzandini (PARENT_PORTAL yoqilgan bo'lsa), o'qituvchi faqat o'z guruhlaridagi baholarni, admin hammasini ko'radi.
     */
    @Transactional(readOnly = true)
    public StudentGradesResponse getStudentGrades(Long studentId, Long groupId, Role viewerRole, Long viewerId) {
        Long centerId = tenantScope.requireCenterId();
        User student = userService.requireStudentInCenter(studentId);
        Long teacherScope = studentAccessPolicy.authorize(centerId, studentId, viewerRole, viewerId);
        Specification<Grade> spec = GradeSpecifications.inCenter(centerId)
                .and(GradeSpecifications.forStudent(studentId));
        if (groupId != null) {
            spec = spec.and(GradeSpecifications.inGroup(groupId));
        }
        if (teacherScope != null) {
            spec = spec.and(GradeSpecifications.taughtBy(teacherScope));
        }
        List<Grade> grades = gradeRepository.findAll(spec, Sort.unsorted());
        List<GradeCalculator.GradePoint> points = grades.stream()
                .map(g -> new GradeCalculator.GradePoint(g.getScore(), g.getMaxScore(), g.getWeight()))
                .toList();
        List<GradeResponse> items = grades.stream()
                .sorted(Comparator.comparing(Grade::getUpdatedAt).reversed())
                .map(GradeResponse::from)
                .toList();
        return new StudentGradesResponse(
                new StudentGradesResponse.StudentRef(student.getId(),
                        student.getFirstName() + " " + student.getLastName()),
                gradeCalculator.averagePercent(points), items.size(), items);
    }

    /** Ball 0 dan maksimumgacha bo'lishini tekshiradi */
    private void requireScoreWithinMax(BigDecimal score, BigDecimal maxScore) {
        if (score.compareTo(maxScore) > 0) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,
                    "Ball maksimal balldan (" + maxScore.stripTrailingZeros().toPlainString() + ") oshmasligi kerak");
        }
    }
}