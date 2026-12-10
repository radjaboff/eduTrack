package com.edutrack.report.controller;

import com.edutrack.auth.security.AuthPrincipal;
import com.edutrack.center.domain.Feature;
import com.edutrack.center.feature.RequiresFeature;
import com.edutrack.common.response.ApiResponse;
import com.edutrack.report.dto.AttendanceReportResponse;
import com.edutrack.report.dto.GroupStatisticsResponse;
import com.edutrack.report.dto.RevenueReportResponse;
import com.edutrack.report.service.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/** Hisobot endpointlari. Davomat va tushum hisobotlari REPORTS_ADVANCED moduliga bog'liq. */
@RestController
@RequestMapping("/api/v1/reports")
@RequiredArgsConstructor
@Tag(name = "Reports", description = "Statistika va hisobotlar")
public class ReportController {

    /** Hisobotlar biznes-mantig'i */
    private final ReportService reportService;

    /** Guruh statistikasi (ADMIN yoki guruhning o'z o'qituvchisi) */
    @GetMapping("/groups/{groupId}/statistics")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    @Operation(summary = "Guruh statistikasi")
    public ApiResponse<GroupStatisticsResponse> groupStatistics(@PathVariable Long groupId,
                                                                @AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(reportService.groupStatistics(groupId, principal.teacherScopeId()));
    }

    /** Davomat hisoboti: ?from=2027-01-01&to=2027-01-31&groupId=1 */
    @GetMapping("/attendance")
    @PreAuthorize("hasRole('ADMIN')")
    @RequiresFeature(Feature.REPORTS_ADVANCED)
    @Operation(summary = "Davomat hisoboti")
    public ApiResponse<AttendanceReportResponse> attendance(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) Long groupId) {
        return ApiResponse.ok(reportService.attendanceReport(from, to, groupId));
    }

    /** Tushum hisoboti: ?from=2027-01-01&to=2027-06-30&groupBy=month (yoki day) */
    @GetMapping("/revenue")
    @PreAuthorize("hasRole('ADMIN')")
    @RequiresFeature(Feature.REPORTS_ADVANCED)
    @Operation(summary = "Tushum hisoboti")
    public ApiResponse<RevenueReportResponse> revenue(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) String groupBy) {
        return ApiResponse.ok(reportService.revenueReport(from, to, groupBy));
    }
}