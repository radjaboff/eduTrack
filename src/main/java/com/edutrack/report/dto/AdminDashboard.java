package com.edutrack.report.dto;

import com.edutrack.payment.dto.PaymentResponse;

import java.math.BigDecimal;
import java.util.List;

/**
 * Markaz administratori dashboard'i.
 *
 * @param role                    doim ADMIN
 * @param studentsCount           o'quvchilar soni
 * @param teachersCount           o'qituvchilar soni
 * @param activeGroupsCount       faol guruhlar soni
 * @param monthRevenue            joriy oy tushumi
 * @param currency                valyuta kodi
 * @param debtorsCount            qarzi bor o'quvchilar soni
 * @param totalDebt               jami qarz (faqat qarzdor guruhlar yig'indisi)
 * @param averageAttendancePercent oxirgi 30 kunlik o'rtacha davomat foizi
 * @param revenueByMonth          oxirgi 6 oy tushumi
 * @param groupFill               guruhlar to'liqligi (eng to'liq 10 tasi)
 * @param recentPayments          so'nggi 5 ta to'lov
 */
public record AdminDashboard(String role, long studentsCount, long teachersCount, long activeGroupsCount,
                             BigDecimal monthRevenue, String currency, long debtorsCount, BigDecimal totalDebt,
                             BigDecimal averageAttendancePercent, List<MonthAmount> revenueByMonth,
                             List<GroupFill> groupFill, List<PaymentResponse> recentPayments)
        implements DashboardResponse {

    /** Bir oy tushumi. */
    public record MonthAmount(String month, BigDecimal amount) {
    }

    /** Guruh to'liqligi (yozilgan va sig'im). */
    public record GroupFill(Long groupId, String groupName, long enrolled, int max) {
    }
}