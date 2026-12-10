package com.edutrack.enrollment.controller;

import com.edutrack.auth.security.AuthPrincipal;
import com.edutrack.common.response.ApiResponse;
import com.edutrack.enrollment.dto.StudentGroupResponse;
import com.edutrack.enrollment.service.StudentGroupsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** O'quvchining guruhlari endpointi. */
@RestController
@RequestMapping("/api/v1/students/{studentId}/groups")
@RequiredArgsConstructor
@Tag(name = "Student groups", description = "O'quvchining guruhlari")
public class StudentGroupsController {

    /** O'quvchi guruhlari servisi */
    private final StudentGroupsService studentGroupsService;

    /** O'quvchining faol guruhlari (ADMIN, o'z guruhlari bo'yicha TEACHER, o'zi STUDENT, farzandi uchun PARENT) */
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER','STUDENT','PARENT')")
    @Operation(summary = "O'quvchining guruhlari")
    public ApiResponse<List<StudentGroupResponse>> list(@PathVariable Long studentId,
                                                        @AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(studentGroupsService.list(studentId, principal.getRole(), principal.getUserId()));
    }
}