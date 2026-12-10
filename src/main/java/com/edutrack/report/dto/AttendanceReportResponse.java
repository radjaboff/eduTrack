package com.edutrack.report.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Davomat hisoboti.
 *
 * @param from           boshlanish sanasi
 * @param to             tugash sanasi
 * @param averagePercent umumiy davomat foizi
 * @param groups         guruhlar bo'yicha
 */
public record AttendanceReportResponse(LocalDate from, LocalDate to, BigDecimal averagePercent,
                                       List<GroupAttendance> groups) {

    /** Bitta guruh bo'yicha davomat. */
    public record GroupAttendance(Long groupId, String groupName, long presentCount, long lateCount,
                                  long absentCount, BigDecimal percent) {
    }
}