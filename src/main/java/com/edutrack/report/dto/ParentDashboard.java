package com.edutrack.report.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * Ota-ona dashboard'i.
 *
 * @param role     doim PARENT
 * @param children farzandlar xulosasi
 */
public record ParentDashboard(String role, List<ChildSummary> children) implements DashboardResponse {

    /** Bitta farzandning xulosasi. */
    public record ChildSummary(Long studentId, String fullName, BigDecimal attendancePercent,
                               BigDecimal averageGradePercent, BigDecimal totalDebt, String currency) {
    }
}