package com.edutrack.user.controller;

import com.edutrack.auth.security.AuthPrincipal;
import com.edutrack.common.response.ApiResponse;
import com.edutrack.user.dto.UserResponse;
import com.edutrack.user.service.ParentStudentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Ota-ona kabineti yordamchi endpointlari (faqat PARENT). */
@RestController
@RequestMapping("/api/v1/parents/me")
@RequiredArgsConstructor
@PreAuthorize("hasRole('PARENT')")
@Tag(name = "Parent portal", description = "Ota-ona kabineti")
public class ParentPortalController {

    /** Ota-ona va o'quvchi bog'lanishlari servisi */
    private final ParentStudentService parentStudentService;

    /** Kirgan ota-onaning farzandlari */
    @GetMapping("/children")
    @Operation(summary = "Mening farzandlarim")
    public ApiResponse<List<UserResponse>> children(@AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(parentStudentService.listChildren(principal.getUserId()));
    }
}