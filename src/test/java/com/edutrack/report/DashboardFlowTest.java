package com.edutrack.report;

import com.edutrack.common.time.AppTime;
import com.edutrack.support.ApiClient;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Dashboard va hisobotlarni haqiqiy PostgreSQL bilan tekshiradi. Test ma'lumotlari bir marta yaratiladi:
 * 1 guruh, 3 o'quvchi, 2 dars davomati, imtihon baholari, 2 to'lov va 2 ta tekshirilmagan topshirish.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Testcontainers
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class DashboardFlowTest {

    /** Testlar uchun vaqtincha PostgreSQL konteyneri */
    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    /** Super admin ma'lumotlari (application-test.yaml bilan bir xil) */
    private static final String SUPER_PHONE = "+998900000000";
    private static final String SUPER_PASSWORD = "SuperParol123";

    /** Asosiy markaz admini telefoni */
    private static final String ADMIN_PHONE = "+998909000001";

    /** Boshqa markaz admini telefoni (izolyatsiyani tekshirish uchun) */
    private static final String OTHER_ADMIN_PHONE = "+998909000002";

    /** HTTP so'rovlarni yuboruvchi vosita */
    @Autowired
    private MockMvc mockMvc;

    /** Obyektni JSON matnga aylantirish uchun */
    @Autowired
    private ObjectMapper objectMapper;

    /** Test yordamchisi */
    private ApiClient api;

    /** Tokenlar */
    private String superToken;
    private String adminToken;
    private String otherAdminToken;
    private String teacher1Token;
    private String teacher2Token;

    /** Id'lar */
    private Long centerId;
    private Long groupId;
    private Long todayLessonId;
    private Long s1;
    private Long s2;
    private Long s3;

    /** Bugungi sana (Toshkent vaqti) */
    private LocalDate today;

    /** Barcha testlardan oldin bir marta: markazlar, o'qituvchilar, guruh, davomat, baho, to'lov va topshirishlar */
    @BeforeAll
    void setUp() throws Exception {
        api = new ApiClient(mockMvc, objectMapper);
        today = AppTime.today();
        superToken = api.login(SUPER_PHONE, SUPER_PASSWORD);
        centerId = api.createCenter(superToken, "Markaz L", ADMIN_PHONE);
        api.createCenter(superToken, "Markaz M", OTHER_ADMIN_PHONE);
        adminToken = api.login(ADMIN_PHONE, ApiClient.PASSWORD);
        otherAdminToken = api.login(OTHER_ADMIN_PHONE, ApiClient.PASSWORD);
        Long teacher1Id = api.createUser(adminToken, "Ustoz", "Birinchi", "TEACHER");
        teacher1Token = api.tokenOf(teacher1Id);
        teacher2Token = api.tokenOf(api.createUser(adminToken, "Ustoz", "Ikkinchi", "TEACHER"));
        Long courseId = api.createCourse(adminToken, 500000, 6);
        groupId = api.createGroup(adminToken, courseId, teacher1Id, 10);
        s1 = api.enrolledStudent(adminToken, groupId);
        s2 = api.enrolledStudent(adminToken, groupId);
        s3 = api.enrolledStudent(adminToken, groupId);

        // Davomat: s1 = 2 bor (100%), s2 = 1 bor + 1 kech (75%), s3 = 2 yo'q (0%). Guruh: 3 bor, 1 kech, 2 yo'q => 58.33%
        Long yesterdayLesson = api.createLesson(teacher1Token, groupId, today.minusDays(1));
        todayLessonId = api.createLesson(teacher1Token, groupId, today);
        mark(yesterdayLesson, "PRESENT", "PRESENT", "ABSENT");
        mark(todayLessonId, "PRESENT", "LATE", "ABSENT");

        // Imtihon (100 dan): s1 = 90, s2 = 70, s3 = 50 => guruh o'rtachasi 70
        api.post(teacher1Token, "/api/v1/groups/" + groupId + "/exams/grades", Map.of(
                        "title", "Oraliq", "maxScore", 100, "weight", 1,
                        "records", List.of(Map.of("studentId", s1, "score", 90),
                                Map.of("studentId", s2, "score", 70), Map.of("studentId", s3, "score", 50))))
                .andExpect(status().isOk());

        // To'lovlar: s1 = 300 000, s2 = 100 000 (oylik hisob: har biriga 500 000 kutiladi)
        pay(s1, "300000");
        pay(s2, "100000");

        // Vazifa va ikki tekshirilmagan topshirish (s2, s3); s1 topshirmagan
        Long assignmentId = api.createAssignment(teacher1Token, groupId, "Vazifa 1");
        api.submitText(api.tokenOf(s2), assignmentId, "javob 2");
        api.submitText(api.tokenOf(s3), assignmentId, "javob 3");
    }

    /** Admin dashboard'i: sonlar, tushum, qarz, davomat, guruh to'liqligi va so'nggi to'lovlar */
    @Test
    void adminDashboardShowsCenterNumbers() throws Exception {
        api.get(adminToken, "/api/v1/dashboard")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("ADMIN"))
                .andExpect(jsonPath("$.data.studentsCount").value(3))
                .andExpect(jsonPath("$.data.teachersCount").value(2))
                .andExpect(jsonPath("$.data.activeGroupsCount").value(1))
                .andExpect(jsonPath("$.data.monthRevenue").value(400000.0))
                .andExpect(jsonPath("$.data.currency").value("UZS"))
                .andExpect(jsonPath("$.data.debtorsCount").value(3))
                .andExpect(jsonPath("$.data.totalDebt").value(1100000.0))
                .andExpect(jsonPath("$.data.averageAttendancePercent").value(58.33))
                .andExpect(jsonPath("$.data.revenueByMonth.length()").value(6))
                .andExpect(jsonPath("$.data.groupFill.length()").value(1))
                .andExpect(jsonPath("$.data.groupFill[0].enrolled").value(3))
                .andExpect(jsonPath("$.data.groupFill[0].max").value(10))
                .andExpect(jsonPath("$.data.recentPayments.length()").value(2));
    }

    /** O'qituvchi dashboard'i: o'z guruhi, tekshirilmagan topshirishlar, guruh ko'rsatkichlari, bugungi darslar */
    @Test
    void teacherDashboardShowsOwnGroups() throws Exception {
        // Guruh jadvali faqat dushanba: bugun dushanba bo'lsa 1 ta, aks holda 0 ta bugungi dars
        int expectedToday = today.getDayOfWeek() == DayOfWeek.MONDAY ? 1 : 0;
        api.get(teacher1Token, "/api/v1/dashboard")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("TEACHER"))
                .andExpect(jsonPath("$.data.groupsCount").value(1))
                .andExpect(jsonPath("$.data.studentsCount").value(3))
                .andExpect(jsonPath("$.data.pendingSubmissionsCount").value(2))
                .andExpect(jsonPath("$.data.todayLessons.length()").value(expectedToday))
                .andExpect(jsonPath("$.data.groups[0].enrolledCount").value(3))
                .andExpect(jsonPath("$.data.groups[0].averageAttendancePercent").value(58.33))
                .andExpect(jsonPath("$.data.groups[0].averageGradePercent").value(70.0));
        if (expectedToday == 1) {
            api.get(teacher1Token, "/api/v1/dashboard")
                    .andExpect(jsonPath("$.data.todayLessons[0].lessonId").value(todayLessonId.intValue()));
        }
        api.get(teacher2Token, "/api/v1/dashboard")
                .andExpect(jsonPath("$.data.groupsCount").value(0))
                .andExpect(jsonPath("$.data.studentsCount").value(0))
                .andExpect(jsonPath("$.data.pendingSubmissionsCount").value(0));
    }

    /** O'quvchi dashboard'i: o'z davomati, bahosi, qarzi va yaqin muddatli vazifalari */
    @Test
    void studentDashboardShowsOwnNumbers() throws Exception {
        api.get(api.tokenOf(s1), "/api/v1/dashboard")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("STUDENT"))
                .andExpect(jsonPath("$.data.attendancePercent").value(100.0))
                .andExpect(jsonPath("$.data.averageGradePercent").value(90.0))
                .andExpect(jsonPath("$.data.totalDebt").value(200000.0))
                .andExpect(jsonPath("$.data.currency").value("UZS"))
                .andExpect(jsonPath("$.data.groups.length()").value(1))
                .andExpect(jsonPath("$.data.upcomingAssignments.length()").value(1))
                .andExpect(jsonPath("$.data.upcomingAssignments[0].submitted").value(false));
        // s2 vazifani topshirgan
        api.get(api.tokenOf(s2), "/api/v1/dashboard")
                .andExpect(jsonPath("$.data.upcomingAssignments[0].submitted").value(true))
                .andExpect(jsonPath("$.data.attendancePercent").value(75.0));
    }

    /** Ota-ona dashboard'i: farzandi ko'rsatkichlari; PARENT_PORTAL o'chiq bo'lsa 403 */
    @Test
    void parentDashboardShowsChildrenAndFollowsPortalFeature() throws Exception {
        Long parent = api.createUser(adminToken, "Ota", "Dashboard", "PARENT");
        api.post(adminToken, "/api/v1/students/" + s1 + "/parents/" + parent, Map.of()).andExpect(status().isCreated());
        String parentToken = api.tokenOf(parent);

        api.get(parentToken, "/api/v1/dashboard")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("PARENT"))
                .andExpect(jsonPath("$.data.children.length()").value(1))
                .andExpect(jsonPath("$.data.children[0].studentId").value(s1.intValue()))
                .andExpect(jsonPath("$.data.children[0].attendancePercent").value(100.0))
                .andExpect(jsonPath("$.data.children[0].totalDebt").value(200000.0));

        setFeature("PARENT_PORTAL", false);
        try {
            api.get(parentToken, "/api/v1/dashboard")
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.code").value("FEATURE_DISABLED"));
        } finally {
            setFeature("PARENT_PORTAL", true);
        }
    }

    /** Platforma egasi dashboard'i: markazlar va guruhlar soni */
    @Test
    void superAdminDashboardShowsPlatformNumbers() throws Exception {
        MvcResult result = api.get(superToken, "/api/v1/dashboard")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("SUPER_ADMIN"))
                .andExpect(jsonPath("$.data.centersCount").value(2))
                .andExpect(jsonPath("$.data.activeCentersCount").value(2))
                .andExpect(jsonPath("$.data.suspendedCentersCount").value(0))
                .andExpect(jsonPath("$.data.groupsCount").value(1))
                .andReturn();
        Number users = JsonPath.read(result.getResponse().getContentAsString(), "$.data.usersCount");
        assertThat(users.intValue()).isGreaterThanOrEqualTo(8);
    }

    /** Boshqa markaz admini o'z (bo'sh) dashboard'ini ko'radi: bu markaz ma'lumoti aralashmaydi */
    @Test
    void otherCenterDashboardIsIsolated() throws Exception {
        api.get(otherAdminToken, "/api/v1/dashboard")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.studentsCount").value(0))
                .andExpect(jsonPath("$.data.activeGroupsCount").value(0))
                .andExpect(jsonPath("$.data.monthRevenue").value(0.0))
                .andExpect(jsonPath("$.data.debtorsCount").value(0))
                .andExpect(jsonPath("$.data.groupFill.length()").value(0));
        api.get(null, "/api/v1/dashboard").andExpect(status().isUnauthorized());
    }

    /** Guruh statistikasi: o'quvchilar bo'yicha davomat va baho; ruxsatlar */
    @Test
    void groupStatisticsShowsStudentsAndRespectsAccess() throws Exception {
        String path = "/api/v1/reports/groups/" + groupId + "/statistics";
        api.get(teacher1Token, path)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.enrolledCount").value(3))
                .andExpect(jsonPath("$.data.maxStudents").value(10))
                .andExpect(jsonPath("$.data.averageAttendancePercent").value(58.33))
                .andExpect(jsonPath("$.data.averageGradePercent").value(70.0))
                .andExpect(jsonPath("$.data.students.length()").value(3))
                .andExpect(jsonPath("$.data.students[?(@.studentId==" + s1 + ")].attendancePercent").value(100.0))
                .andExpect(jsonPath("$.data.students[?(@.studentId==" + s2 + ")].attendancePercent").value(75.0))
                .andExpect(jsonPath("$.data.students[?(@.studentId==" + s3 + ")].averageGradePercent").value(50.0))
                .andExpect(jsonPath("$.data.students[?(@.studentId==" + s1 + ")].markedLessons").value(2));
        api.get(adminToken, path).andExpect(status().isOk());
        api.get(teacher2Token, path).andExpect(status().isNotFound());
        api.get(otherAdminToken, path).andExpect(status().isNotFound());
        api.get(api.tokenOf(s1), path).andExpect(status().isForbidden());
    }

    /** Davomat hisoboti: guruh va umumiy foiz, filtr, tekshiruvlar, ruxsat va modul bayrog'i */
    @Test
    void attendanceReportWorksAndValidates() throws Exception {
        String range = "from=" + today.minusDays(7) + "&to=" + today;
        api.get(adminToken, "/api/v1/reports/attendance?" + range)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.averagePercent").value(58.33))
                .andExpect(jsonPath("$.data.groups.length()").value(1))
                .andExpect(jsonPath("$.data.groups[0].presentCount").value(3))
                .andExpect(jsonPath("$.data.groups[0].lateCount").value(1))
                .andExpect(jsonPath("$.data.groups[0].absentCount").value(2))
                .andExpect(jsonPath("$.data.groups[0].percent").value(58.33));
        api.get(adminToken, "/api/v1/reports/attendance?" + range + "&groupId=" + groupId)
                .andExpect(jsonPath("$.data.groups.length()").value(1));
        // Kelajakdagi oraliqda yozuv yo'q
        api.get(adminToken, "/api/v1/reports/attendance?from=" + today.plusDays(10) + "&to=" + today.plusDays(20))
                .andExpect(jsonPath("$.data.groups.length()").value(0))
                .andExpect(jsonPath("$.data.averagePercent").value(0.0));

        api.get(adminToken, "/api/v1/reports/attendance?from=" + today + "&to=" + today.minusDays(1))
                .andExpect(status().isBadRequest());
        api.get(adminToken, "/api/v1/reports/attendance?from=" + today.minusDays(400) + "&to=" + today)
                .andExpect(status().isBadRequest());
        api.get(adminToken, "/api/v1/reports/attendance?to=" + today).andExpect(status().isBadRequest());
        api.get(teacher1Token, "/api/v1/reports/attendance?" + range).andExpect(status().isForbidden());
        // Begona markazning guruhi bilan so'rash 404
        api.get(otherAdminToken, "/api/v1/reports/attendance?" + range + "&groupId=" + groupId)
                .andExpect(status().isNotFound());

        setFeature("REPORTS_ADVANCED", false);
        try {
            api.get(adminToken, "/api/v1/reports/attendance?" + range)
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.code").value("FEATURE_DISABLED"));
            // Guruh statistikasi bu bayroqqa bog'liq emas
            api.get(adminToken, "/api/v1/reports/groups/" + groupId + "/statistics").andExpect(status().isOk());
        } finally {
            setFeature("REPORTS_ADVANCED", true);
        }
    }

    /** Tushum hisoboti: kun va oy bo'yicha, bo'sh davrlar 0 bilan, noto'g'ri groupBy 400 */
    @Test
    void revenueReportFillsEmptyPeriods() throws Exception {
        api.get(adminToken, "/api/v1/reports/revenue?from=" + today + "&to=" + today + "&groupBy=day")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.groupBy").value("day"))
                .andExpect(jsonPath("$.data.total").value(400000.0))
                .andExpect(jsonPath("$.data.items.length()").value(1))
                .andExpect(jsonPath("$.data.items[0].period").value(today.toString()))
                .andExpect(jsonPath("$.data.items[0].amount").value(400000.0));
        // 3 kunlik oraliq: bugungi kun 400 000, qolganlari 0
        api.get(adminToken, "/api/v1/reports/revenue?from=" + today.minusDays(2) + "&to=" + today + "&groupBy=day")
                .andExpect(jsonPath("$.data.items.length()").value(3))
                .andExpect(jsonPath("$.data.items[0].amount").value(0.0))
                .andExpect(jsonPath("$.data.total").value(400000.0));
        // groupBy berilmasa oy bo'yicha: joriy oy ichida bitta element
        api.get(adminToken, "/api/v1/reports/revenue?from=" + today + "&to=" + today)
                .andExpect(jsonPath("$.data.groupBy").value("month"))
                .andExpect(jsonPath("$.data.items.length()").value(1));
        api.get(adminToken, "/api/v1/reports/revenue?from=" + today + "&to=" + today + "&groupBy=week")
                .andExpect(status().isBadRequest());
        api.get(teacher1Token, "/api/v1/reports/revenue?from=" + today + "&to=" + today)
                .andExpect(status().isForbidden());
        // Boshqa markaz tushumi 0
        api.get(otherAdminToken, "/api/v1/reports/revenue?from=" + today + "&to=" + today + "&groupBy=day")
                .andExpect(jsonPath("$.data.total").value(0.0));
    }

    /** Darsga davomat belgilaydi: uch o'quvchi uchun ketma-ket holatlar (s1, s2, s3) */
    private void mark(Long lessonId, String status1, String status2, String status3) throws Exception {
        api.post(teacher1Token, "/api/v1/lessons/" + lessonId + "/attendance", Map.of("records", List.of(
                        Map.of("studentId", s1, "status", status1),
                        Map.of("studentId", s2, "status", status2),
                        Map.of("studentId", s3, "status", status3))))
                .andExpect(status().isOk());
    }

    /** O'quvchi uchun naqd to'lov qabul qiladi */
    private void pay(Long studentId, String amount) throws Exception {
        api.post(adminToken, "/api/v1/payments", Map.of("studentId", studentId, "groupId", groupId,
                        "amount", new BigDecimal(amount), "method", "CASH"))
                .andExpect(status().isCreated());
    }

    /** SUPER_ADMIN nomidan markazning modulini yoqadi yoki o'chiradi */
    private void setFeature(String feature, boolean enabled) throws Exception {
        api.put(superToken, "/api/v1/centers/" + centerId + "/features",
                Map.of("features", Map.of(feature, enabled))).andExpect(status().isOk());
    }
}