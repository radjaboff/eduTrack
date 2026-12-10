package com.edutrack.report.dto;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.util.List;

/**
 * O'qituvchi dashboard'i.
 *
 * @param role                    doim TEACHER
 * @param groupsCount             faol guruhlar soni
 * @param studentsCount           o'quvchilar soni (takrorlanmagan)
 * @param pendingSubmissionsCount tekshirilmagan topshirishlar soni
 * @param todayLessons            bugungi darslar (jadval bo'yicha)
 * @param groups                  guruhlar xulosasi
 */
public record TeacherDashboard(String role, long groupsCount, long studentsCount, long pendingSubmissionsCount,
                               List<TodayLesson> todayLessons, List<GroupSummary> groups)
        implements DashboardResponse {

    /** Bugungi dars: guruh, vaqt va (yaratilgan bo'lsa) dars id'si. */
    public record TodayLesson(Long groupId, String groupName, LocalTime startTime, LocalTime endTime, Long lessonId) {
    }

    /** Guruh xulosasi. */
    public record GroupSummary(Long groupId, String groupName, long enrolledCount,
                               BigDecimal averageAttendancePercent, BigDecimal averageGradePercent) {
    }
}