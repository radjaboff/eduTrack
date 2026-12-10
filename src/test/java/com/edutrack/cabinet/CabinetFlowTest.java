package com.edutrack.cabinet;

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
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Kabinet yordamchi API'larini tekshiradi: parol, joriy markaz, farzandlarim, mening guruhlarim, mening vazifalarim. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Testcontainers
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class CabinetFlowTest {

    /** Testlar uchun vaqtincha PostgreSQL konteyneri */
    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    /** Super admin ma'lumotlari (application-test.yaml bilan bir xil) */
    private static final String SUPER_PHONE = "+998900000000";
    private static final String SUPER_PASSWORD = "SuperParol123";

    /** Markaz admini telefoni */
    private static final String ADMIN_PHONE = "+998908200001";

    /** Yangi parol (parol almashtirish testi uchun) */
    private static final String NEW_PASSWORD = "YangiParol999";

    /** HTTP so'rovlarni yuboruvchi vosita */
    @Autowired
    private MockMvc mockMvc;

    /** Obyektni JSON matnga aylantirish uchun */
    @Autowired
    private ObjectMapper objectMapper;

    /** Test yordamchisi */
    private ApiClient api;

    /** Tokenlar va id'lar */
    private String superToken;
    private String adminToken;
    private String teacher1Token;
    private Long teacher1Id;
    private Long teacher2Id;
    private Long centerId;
    private Long courseId;

    /** Barcha testlardan oldin bir marta: markaz, ikki o'qituvchi va kurs yaratadi */
    @BeforeAll
    void setUp() throws Exception {
        api = new ApiClient(mockMvc, objectMapper);
        superToken = api.login(SUPER_PHONE, SUPER_PASSWORD);
        centerId = api.createCenter(superToken, "Markaz J", ADMIN_PHONE);
        adminToken = api.login(ADMIN_PHONE, ApiClient.PASSWORD);
        teacher1Id = api.createUser(adminToken, "Ustoz", "Birinchi", "TEACHER");
        teacher1Token = api.tokenOf(teacher1Id);
        teacher2Id = api.createUser(adminToken, "Ustoz", "Ikkinchi", "TEACHER");
        courseId = api.createCourse(adminToken, 500000, 6);
    }

    /** Parol almashtirish: xato maydonga bog'lanadi, muvaffaqiyatdan keyin eski refresh token ishlamaydi */
    @Test
    void passwordChangeRevokesSessions() throws Exception {
        Long studentId = api.createStudent(adminToken);
        String phone = api.phoneOf(studentId);
        MvcResult login = api.post(null, "/api/v1/auth/login", Map.of("phone", phone, "password", ApiClient.PASSWORD))
                .andExpect(status().isOk()).andReturn();
        String body = login.getResponse().getContentAsString();
        String access = JsonPath.read(body, "$.data.accessToken");
        String refresh = JsonPath.read(body, "$.data.refreshToken");

        api.put(access, "/api/v1/auth/password", Map.of("currentPassword", "NotogriParol1", "newPassword", NEW_PASSWORD))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors[0].field").value("currentPassword"));
        api.put(access, "/api/v1/auth/password",
                        Map.of("currentPassword", ApiClient.PASSWORD, "newPassword", ApiClient.PASSWORD))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("newPassword"));
        api.put(access, "/api/v1/auth/password",
                        Map.of("currentPassword", ApiClient.PASSWORD, "newPassword", NEW_PASSWORD))
                .andExpect(status().isOk());

        api.post(null, "/api/v1/auth/refresh", Map.of("refreshToken", refresh))
                .andExpect(status().isUnauthorized());
        api.post(null, "/api/v1/auth/login", Map.of("phone", phone, "password", NEW_PASSWORD))
                .andExpect(status().isOk());
        api.post(null, "/api/v1/auth/login", Map.of("phone", phone, "password", ApiClient.PASSWORD))
                .andExpect(status().isUnauthorized());
    }

    /** Joriy markaz ma'lumoti markaz rollariga ochiq, SUPER_ADMIN uchun yopiq */
    @Test
    void currentCenterIsVisibleToCenterRoles() throws Exception {
        String studentToken = api.tokenOf(api.createStudent(adminToken));
        for (String token : new String[]{adminToken, teacher1Token, studentToken}) {
            api.get(token, "/api/v1/centers/current")
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.name").value("Markaz J"));
        }
        api.get(superToken, "/api/v1/centers/current").andExpect(status().isForbidden());
    }

    /** Ota-ona faqat bog'langan farzandlarini ko'radi; PARENT_PORTAL o'chiq bo'lsa 403; o'quvchi 403 */
    @Test
    void parentSeesOnlyLinkedChildren() throws Exception {
        Long child = api.createStudent(adminToken);
        Long linkedParent = api.createUser(adminToken, "Ota", "Bog'langan", "PARENT");
        Long otherParent = api.createUser(adminToken, "Ota", "Bog'lanmagan", "PARENT");
        api.post(adminToken, "/api/v1/students/" + child + "/parents/" + linkedParent, Map.of())
                .andExpect(status().isCreated());
        String linkedToken = api.tokenOf(linkedParent);

        api.get(linkedToken, "/api/v1/parents/me/children")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].id").value(child.intValue()));
        api.get(api.tokenOf(otherParent), "/api/v1/parents/me/children")
                .andExpect(jsonPath("$.data.length()").value(0));
        api.get(api.tokenOf(child), "/api/v1/parents/me/children").andExpect(status().isForbidden());

        setFeature("PARENT_PORTAL", false);
        try {
            api.get(linkedToken, "/api/v1/parents/me/children")
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.code").value("FEATURE_DISABLED"));
        } finally {
            setFeature("PARENT_PORTAL", true);
        }
    }

    /** Mening guruhlarim: jadval bilan; boshqa o'quvchi 404; o'qituvchi faqat o'z guruhini ko'radi; ota-ona farzandini */
    @Test
    void studentGroupsAreScopedByViewer() throws Exception {
        Long group1 = api.createGroup(adminToken, courseId, teacher1Id, 10);
        Long group2 = api.createGroup(adminToken, courseId, teacher2Id, 10);
        Long studentId = api.enrolledStudent(adminToken, group1);
        api.post(adminToken, "/api/v1/enrollments", Map.of("studentId", studentId, "groupId", group2))
                .andExpect(status().isCreated());
        Long other = api.createStudent(adminToken);
        Long parent = api.createUser(adminToken, "Ota", "Guruh", "PARENT");
        api.post(adminToken, "/api/v1/students/" + studentId + "/parents/" + parent, Map.of())
                .andExpect(status().isCreated());

        api.get(api.tokenOf(studentId), "/api/v1/students/" + studentId + "/groups")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(2))
                .andExpect(jsonPath("$.data[0].group.schedule.length()").value(1));
        api.get(api.tokenOf(other), "/api/v1/students/" + studentId + "/groups").andExpect(status().isNotFound());
        api.get(teacher1Token, "/api/v1/students/" + studentId + "/groups")
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].group.id").value(group1.intValue()));
        api.get(adminToken, "/api/v1/students/" + studentId + "/groups")
                .andExpect(jsonPath("$.data.length()").value(2));
        api.get(api.tokenOf(parent), "/api/v1/students/" + studentId + "/groups")
                .andExpect(jsonPath("$.data.length()").value(2));
    }

    /** Mening vazifalarim: PENDING, SUBMITTED va GRADED holatlari, filtrlar, ruxsatlar va modul bayrog'i */
    @Test
    void studentAssignmentsShowStatuses() throws Exception {
        Long groupId = api.createGroup(adminToken, courseId, teacher1Id, 10);
        Long studentId = api.enrolledStudent(adminToken, groupId);
        String studentToken = api.tokenOf(studentId);
        Long a1 = createAssignment(groupId, "A1");
        Long a2 = createAssignment(groupId, "A2");
        createAssignment(groupId, "A3");
        submitText(studentToken, a1, "javob 1");
        Long submission2 = submitText(studentToken, a2, "javob 2");
        api.put(teacher1Token, "/api/v1/submissions/" + submission2 + "/grade", Map.of("score", 8, "comment", "yaxshi"))
                .andExpect(status().isOk());

        String base = "/api/v1/students/" + studentId + "/assignments";
        api.get(studentToken, base + "?size=50")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(3));
        api.get(studentToken, base + "?status=PENDING")
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].title").value("A3"));
        api.get(studentToken, base + "?status=SUBMITTED")
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].title").value("A1"));
        api.get(studentToken, base + "?status=GRADED")
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].submission.score").value(8.0));
        api.get(studentToken, base + "?groupId=" + (groupId + 9999)).andExpect(jsonPath("$.data.totalElements").value(0));
        api.get(studentToken, base + "?sort=bogus,asc").andExpect(status().isBadRequest());
        api.get(teacher1Token, base).andExpect(status().isForbidden());
        api.get(api.tokenOf(api.createStudent(adminToken)), base).andExpect(status().isNotFound());

        setFeature("ASSIGNMENTS", false);
        try {
            api.get(studentToken, base)
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.code").value("FEATURE_DISABLED"));
        } finally {
            setFeature("ASSIGNMENTS", true);
        }
    }

    /** R1: baholangandan keyin o'quvchi o'z topshirishida ball, maksimum va izohni ko'radi */
    @Test
    void submissionShowsScoreAfterGrading() throws Exception {
        Long groupId = api.createGroup(adminToken, courseId, teacher1Id, 10);
        Long studentId = api.enrolledStudent(adminToken, groupId);
        String studentToken = api.tokenOf(studentId);
        Long assignmentId = createAssignment(groupId, "R1");
        Long submissionId = submitText(studentToken, assignmentId, "javob");

        api.get(studentToken, "/api/v1/assignments/" + assignmentId + "/submissions/me")
                .andExpect(jsonPath("$.data.graded").value(false))
                .andExpect(jsonPath("$.data.score").doesNotExist());
        api.put(teacher1Token, "/api/v1/submissions/" + submissionId + "/grade", Map.of("score", 9, "comment", "a'lo"))
                .andExpect(status().isOk());
        api.get(studentToken, "/api/v1/assignments/" + assignmentId + "/submissions/me")
                .andExpect(jsonPath("$.data.graded").value(true))
                .andExpect(jsonPath("$.data.score").value(9.0))
                .andExpect(jsonPath("$.data.maxScore").value(10.0))
                .andExpect(jsonPath("$.data.gradeComment").value("a'lo"));
    }

    /** Birinchi o'qituvchi nomidan vazifa yaratadi (muddat 7 kundan keyin, maksimal ball 10) */
    private Long createAssignment(Long groupId, String title) throws Exception {
        Map<String, Object> body = Map.of("title", title, "description", "Test",
                "deadline", Instant.now().plus(7, ChronoUnit.DAYS).toString(),
                "maxScore", new BigDecimal("10"), "weight", BigDecimal.ONE);
        return api.idOf(api.post(teacher1Token, "/api/v1/groups/" + groupId + "/assignments", body)
                .andExpect(status().isCreated()).andReturn());
    }

    /** O'quvchi nomidan matnli javob topshiradi, topshirish id'sini qaytaradi */
    private Long submitText(String studentToken, Long assignmentId, String text) throws Exception {
        MvcResult result = mockMvc.perform(multipart("/api/v1/assignments/{id}/submissions", assignmentId)
                        .header("Authorization", "Bearer " + studentToken)
                        .param("text", text))
                .andExpect(status().isCreated())
                .andReturn();
        return api.idOf(result);
    }

    /** SUPER_ADMIN nomidan markazning modulini yoqadi yoki o'chiradi */
    private void setFeature(String feature, boolean enabled) throws Exception {
        api.put(superToken, "/api/v1/centers/" + centerId + "/features",
                Map.of("features", Map.of(feature, enabled))).andExpect(status().isOk());
    }
}