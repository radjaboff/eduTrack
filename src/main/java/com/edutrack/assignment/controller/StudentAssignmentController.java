package com.edutrack.assignment.controller;

import com.edutrack.assignment.domain.StudentAssignmentStatus;
import com.edutrack.assignment.dto.StudentAssignmentResponse;
import com.edutrack.assignment.service.StudentAssignmentService;
import com.edutrack.auth.security.AuthPrincipal;
import com.edutrack.center.domain.Feature;
import com.edutrack.center.feature.RequiresFeature;
import com.edutrack.common.response.ApiResponse;
import com.edutrack.common.response.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** O'quvchining vazifalari endpointi. Markazda ASSIGNMENTS moduli o'chiq bo'lsa 403 FEATURE_DISABLED qaytadi. */
@RestController
@RequestMapping("/api/v1/students/{studentId}/assignments")
@RequiredArgsConstructor
@RequiresFeature(Feature.ASSIGNMENTS)
@Tag(name = "Student assignments", description = "O'quvchining vazifalari")
public class StudentAssignmentController {

    /** O'quvchi vazifalari servisi */
    private final StudentAssignmentService studentAssignmentService;

    /** Ro'yxat: ?groupId=1&status=PENDING&page=0&size=20&sort=deadline,asc (saralash: deadline yoki title) */
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','STUDENT','PARENT')")
    @Operation(summary = "O'quvchining vazifalari (holati bilan)")
    public ApiResponse<PageResponse<StudentAssignmentResponse>> list(
            @PathVariable Long studentId,
            @RequestParam(required = false) Long groupId,
            @RequestParam(required = false) StudentAssignmentStatus status,
            @AuthenticationPrincipal AuthPrincipal principal,
            @ParameterObject @PageableDefault(size = 20, sort = "deadline", direction = Sort.Direction.ASC)
            Pageable pageable) {
        return ApiResponse.ok(studentAssignmentService.list(
                studentId, groupId, status, principal.getRole(), principal.getUserId(), pageable));
    }
}