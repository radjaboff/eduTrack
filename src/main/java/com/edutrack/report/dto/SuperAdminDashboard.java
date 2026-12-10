package com.edutrack.report.dto;

/**
 * Platforma egasi dashboard'i.
 *
 * @param role                  doim SUPER_ADMIN
 * @param centersCount          markazlar soni
 * @param activeCentersCount    faol markazlar soni
 * @param suspendedCentersCount to'xtatilgan markazlar soni
 * @param usersCount            foydalanuvchilar soni (o'chirilmaganlar)
 * @param groupsCount           guruhlar soni
 */
public record SuperAdminDashboard(String role, long centersCount, long activeCentersCount,
                                  long suspendedCentersCount, long usersCount, long groupsCount)
        implements DashboardResponse {
}