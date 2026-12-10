package com.edutrack.report.controller;

import com.edutrack.auth.security.AuthPrincipal;
import com.edutrack.common.response.ApiResponse;
import com.edutrack.report.dto.DashboardResponse;
import com.edutrack.report.service.DashboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Dashboard endpointi: barcha rollar uchun, javob roliga qarab o'zgaradi. */
@RestController
@RequestMapping("/api/v1/dashboard")
@RequiredArgsConstructor
@Tag(name = "Dashboard", description = "Rolga qarab turlicha bosh sahifa ma'lumotlari")
public class DashboardController {

    /** Dashboard biznes-mantig'i */
    private final DashboardService dashboardService;

    /** Kirgan foydalanuvchi roliga mos dashboard */
    @GetMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Dashboard (rolga qarab)")
    public ApiResponse<DashboardResponse> get(@AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(dashboardService.get(principal.getRole(), principal.getUserId()));
    }
}