package com.edutrack.grade.controller;

import com.edutrack.auth.security.AuthPrincipal;
import com.edutrack.center.domain.Feature;
import com.edutrack.center.feature.RequiresFeature;
import com.edutrack.common.response.ApiResponse;
import com.edutrack.grade.dto.ExamGradesRequest;
import com.edutrack.grade.dto.GradeRequest;
import com.edutrack.grade.dto.GradeResponse;
import com.edutrack.grade.dto.StudentGradesResponse;
import com.edutrack.grade.service.GradeService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Baholar endpointlari. Markazda GRADES moduli o'chiq bo'lsa 403 FEATURE_DISABLED qaytadi. */
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@RequiresFeature(Feature.GRADES)
@Tag(name = "Grades", description = "Vazifa va imtihon baholari")
public class GradeController {

    /** Baholar biznes-mantig'i */
    private final GradeService gradeService;

    /** Topshirishga baho qo'yadi yoki yangilaydi (faqat guruhning o'z o'qituvchisi) */
    @PutMapping("/submissions/{submissionId}/grade")
    @PreAuthorize("hasRole('TEACHER')")
    @Operation(summary = "Topshirishga baho qo'yish")
    public ApiResponse<GradeResponse> gradeSubmission(@PathVariable Long submissionId,
                                                      @Valid @RequestBody GradeRequest request,
                                                      @AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok("Baho saqlandi", gradeService.gradeSubmission(submissionId, request, principal.getUserId()));
    }

    /** Imtihon baholarini ommaviy qo'yadi (shu nom bilan qayta yuborilsa yangilanadi) */
    @PostMapping("/groups/{groupId}/exams/grades")
    @PreAuthorize("hasRole('TEACHER')")
    @Operation(summary = "Imtihon baholarini qo'yish (ommaviy)")
    public ApiResponse<List<GradeResponse>> gradeExam(@PathVariable Long groupId,
                                                      @Valid @RequestBody ExamGradesRequest request,
                                                      @AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok("Baholar saqlandi", gradeService.gradeExam(groupId, request, principal.getUserId()));
    }

    /** O'quvchi baholari va o'rtacha bahosi: ?groupId=1 */
    @GetMapping("/students/{studentId}/grades")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER','STUDENT','PARENT')")
    @Operation(summary = "O'quvchi baholari va o'rtacha baho")
    public ApiResponse<StudentGradesResponse> getStudentGrades(@PathVariable Long studentId,
                                                               @RequestParam(required = false) Long groupId,
                                                               @AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(gradeService.getStudentGrades(
                studentId, groupId, principal.getRole(), principal.getUserId()));
    }
}