package com.edutrack.report.dto;

import io.swagger.v3.oas.annotations.media.Schema;

/** Dashboard javobi: tarkibi kirgan foydalanuvchi roliga qarab o'zgaradi, rol "role" maydonida. */
@Schema(description = "Rolga qarab turlicha dashboard javobi",
        oneOf = {SuperAdminDashboard.class, AdminDashboard.class, TeacherDashboard.class,
                StudentDashboard.class, ParentDashboard.class})
public interface DashboardResponse {

    /** Dashboard qaysi rolga tegishli ekanini bildiradi (SUPER_ADMIN, ADMIN, TEACHER, STUDENT, PARENT) */
    String role();
}