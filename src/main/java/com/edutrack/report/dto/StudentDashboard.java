package com.edutrack.report.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * O'quvchi dashboard'i.
 *
 * @param role                doim STUDENT
 * @param attendancePercent   davomat foizi (butun davr)
 * @param averageGradePercent vaznli o'rtacha baho (foizda)
 * @param totalDebt           jami qarz (faqat qarzdor guruhlar yig'indisi)
 * @param currency            valyuta kodi
 * @param groups              faol guruhlar
 * @param upcomingAssignments yaqin muddatli vazifalar (ko'pi bilan 5 ta)
 */
public record StudentDashboard(String role, BigDecimal attendancePercent, BigDecimal averageGradePercent,
                               BigDecimal totalDebt, String currency, List<GroupRef> groups,
                               List<UpcomingAssignment> upcomingAssignments)
        implements DashboardResponse {

    /** Guruhning qisqa ma'lumoti. */
    public record GroupRef(Long groupId, String groupName) {
    }

    /** Yaqin muddatli vazifa; submitted = topshirilgan (lekin hali baholanmagan). */
    public record UpcomingAssignment(Long assignmentId, String title, String groupName, Instant deadline,
                                     boolean submitted) {
    }
}