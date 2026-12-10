package com.edutrack.assignment.controller;

import com.edutrack.assignment.dto.AssignmentResponse;
import com.edutrack.assignment.dto.CreateAssignmentRequest;
import com.edutrack.assignment.service.AssignmentService;
import com.edutrack.auth.security.AuthPrincipal;
import com.edutrack.center.domain.Feature;
import com.edutrack.center.feature.RequiresFeature;
import com.edutrack.common.response.ApiResponse;
import com.edutrack.common.response.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Vazifalar endpointlari. Markazda ASSIGNMENTS moduli o'chiq bo'lsa 403 FEATURE_DISABLED qaytadi. */
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@RequiresFeature(Feature.ASSIGNMENTS)
@Tag(name = "Assignments", description = "Vazifalar")
public class AssignmentController {

    /** Vazifalar biznes-mantig'i */
    private final AssignmentService assignmentService;

    /** Guruhga vazifa beradi (faqat guruhning o'z o'qituvchisi), 201 Created */
    @PostMapping("/groups/{groupId}/assignments")
    @PreAuthorize("hasRole('TEACHER')")
    @Operation(summary = "Vazifa yaratish")
    public ResponseEntity<ApiResponse<AssignmentResponse>> create(@PathVariable Long groupId,
                                                                  @Valid @RequestBody CreateAssignmentRequest request,
                                                                  @AuthenticationPrincipal AuthPrincipal principal) {
        AssignmentResponse created = assignmentService.create(groupId, request, principal.getUserId());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Vazifa yaratildi", created));
    }

    /** Guruh vazifalari: ?page=0&size=20&sort=deadline,desc */
    @GetMapping("/groups/{groupId}/assignments")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER','STUDENT')")
    @Operation(summary = "Guruh vazifalari ro'yxati")
    public ApiResponse<PageResponse<AssignmentResponse>> list(
            @PathVariable Long groupId,
            @AuthenticationPrincipal AuthPrincipal principal,
            @ParameterObject @PageableDefault(size = 20, sort = "deadline", direction = Sort.Direction.DESC)
            Pageable pageable) {
        return ApiResponse.ok(assignmentService.list(groupId, principal.getRole(), principal.getUserId(), pageable));
    }

    /** Bitta vazifa */
    @GetMapping("/assignments/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER','STUDENT')")
    @Operation(summary = "Vazifani id bo'yicha olish")
    public ApiResponse<AssignmentResponse> getById(@PathVariable Long id,
                                                   @AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(assignmentService.getById(id, principal.getRole(), principal.getUserId()));
    }
}