package com.edutrack.user;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Markazlar o'rtasidagi ma'lumot izolyatsiyasini haqiqiy PostgreSQL (Testcontainers) bilan tekshiradi:
 * A markaz admini B markaz ma'lumotini ko'ra, o'zgartira va o'chira olmasligi kerak.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Testcontainers
@TestInstance(TestInstance.Lifecycle.PER_CLASS) // @BeforeAll metodi static bo'lmasligi uchun
class TenantIsolationTest {

    /** Testlar uchun vaqtincha PostgreSQL konteyneri; @ServiceConnection uni avtomatik datasource'ga ulaydi */
    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    /** Authorization sarlavhasi nomi */
    private static final String AUTH = "Authorization";

    /** Super admin telefoni (application-test.yaml bilan bir xil) */
    private static final String SUPER_PHONE = "+998900000000";

    /** Super admin paroli (application-test.yaml bilan bir xil) */
    private static final String SUPER_PASSWORD = "SuperParol123";

    /** Testdagi barcha oddiy foydalanuvchilar paroli */
    private static final String PASSWORD = "Parol12345";

    /** A markaz admini telefoni */
    private static final String PHONE_ADMIN_A = "+998901000001";

    /** B markaz admini telefoni */
    private static final String PHONE_ADMIN_B = "+998901000002";

    /** A markaz o'quvchisi telefoni */
    private static final String PHONE_STUDENT_A = "+998901000003";

    /** B markaz o'quvchisi telefoni */
    private static final String PHONE_STUDENT_B = "+998901000004";

    /** B markaz ota-onasi telefoni */
    private static final String PHONE_PARENT_B = "+998901000005";

    /** HTTP so'rovlarni serverni ishga tushirmasdan yuboruvchi vosita */
    @Autowired
    private MockMvc mockMvc;

    /** Obyektni JSON matnga aylantirish uchun */
    @Autowired
    private ObjectMapper objectMapper;

    /** A markaz admini tokeni */
    private String adminAToken;

    /** B markaz admini tokeni */
    private String adminBToken;

    /** A markaz o'quvchisi id'si */
    private Long studentAId;

    /** B markaz ota-onasi id'si */
    private Long parentBId;

    /** Barcha testlardan oldin bir marta: ikki markaz, ularning adminlari va o'quvchilarini yaratadi */
    @BeforeAll
    void setUp() throws Exception {
        String superToken = login(SUPER_PHONE, SUPER_PASSWORD);
        createCenter(superToken, "Markaz A", PHONE_ADMIN_A);
        createCenter(superToken, "Markaz B", PHONE_ADMIN_B);
        adminAToken = login(PHONE_ADMIN_A, PASSWORD);
        adminBToken = login(PHONE_ADMIN_B, PASSWORD);
        studentAId = createUser(adminAToken, "Ali", "Alivev", PHONE_STUDENT_A, "STUDENT");
        createUser(adminBToken, "Vali", "Valiyev", PHONE_STUDENT_B, "STUDENT");
        parentBId = createUser(adminBToken, "Parent", "Bparent", PHONE_PARENT_B, "PARENT");
    }

    /** Admin o'z markazidagi foydalanuvchini ko'ra oladi */
    @Test
    void adminCanReadOwnCenterUser() throws Exception {
        mockMvc.perform(get("/api/v1/users/{id}", studentAId).header(AUTH, bearer(adminAToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.phone").value(PHONE_STUDENT_A));
    }

    /** B admin A markaz foydalanuvchisini ko'ra olmaydi (404) */
    @Test
    void adminCannotReadUserOfAnotherCenter() throws Exception {
        mockMvc.perform(get("/api/v1/users/{id}", studentAId).header(AUTH, bearer(adminBToken)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
    }

    /** B admin A markaz foydalanuvchisini bloklay olmaydi */
    @Test
    void adminCannotChangeStatusOfAnotherCenterUser() throws Exception {
        mockMvc.perform(patch("/api/v1/users/{id}/status", studentAId)
                        .header(AUTH, bearer(adminBToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"BLOCKED\"}"))
                .andExpect(status().isNotFound());
    }

    /** B admin A markaz foydalanuvchisi parolini tiklay olmaydi */
    @Test
    void adminCannotResetPasswordOfAnotherCenterUser() throws Exception {
        mockMvc.perform(put("/api/v1/users/{id}/password", studentAId)
                        .header(AUTH, bearer(adminBToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"newPassword\":\"YangiParol123\"}"))
                .andExpect(status().isNotFound());
    }

    /** B admin A markaz foydalanuvchisini o'chira olmaydi */
    @Test
    void adminCannotDeleteUserOfAnotherCenter() throws Exception {
        mockMvc.perform(delete("/api/v1/users/{id}", studentAId).header(AUTH, bearer(adminBToken)))
                .andExpect(status().isNotFound());
    }

    /** Ro'yxatda faqat o'z markazi foydalanuvchilari chiqadi */
    @Test
    void listContainsOnlyOwnCenterUsers() throws Exception {
        MvcResult result = mockMvc.perform(get("/api/v1/users?size=100").header(AUTH, bearer(adminBToken)))
                .andExpect(status().isOk())
                .andReturn();
        List<String> phones = JsonPath.read(result.getResponse().getContentAsString(), "$.data.content[*].phone");
        assertThat(phones).contains(PHONE_STUDENT_B, PHONE_PARENT_B, PHONE_ADMIN_B);
        assertThat(phones).doesNotContain(PHONE_STUDENT_A, PHONE_ADMIN_A);
    }

    /** B admin A markaz o'quvchisiga o'z ota-onasini bog'lay olmaydi */
    @Test
    void adminCannotLinkParentToStudentOfAnotherCenter() throws Exception {
        mockMvc.perform(post("/api/v1/students/{s}/parents/{p}", studentAId, parentBId)
                        .header(AUTH, bearer(adminBToken)))
                .andExpect(status().isNotFound());
    }

    /** Telefon raqami butun tizimda noyob (boshqa markazda ham takrorlanmaydi) */
    @Test
    void duplicatePhoneIsRejected() throws Exception {
        mockMvc.perform(post("/api/v1/users")
                        .header(AUTH, bearer(adminBToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(userJson("Takror", "Telefon", PHONE_STUDENT_A, "STUDENT")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CONFLICT"));
    }

    /** Admin ADMIN rolini yarata olmaydi */
    @Test
    void adminCannotCreateAdminRole() throws Exception {
        mockMvc.perform(post("/api/v1/users")
                        .header(AUTH, bearer(adminAToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(userJson("Yangi", "Admin", "+998901000090", "ADMIN")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    /** Ruxsat etilmagan maydon bo'yicha saralash 400 qaytaradi */
    @Test
    void invalidSortFieldIsRejected() throws Exception {
        mockMvc.perform(get("/api/v1/users?sort=passwordHash,asc").header(AUTH, bearer(adminAToken)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    /** Tokensiz so'rov 401 qaytaradi (yagona JSON formatda) */
    @Test
    void requestWithoutTokenIsUnauthorized() throws Exception {
        mockMvc.perform(get("/api/v1/users"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    /** Markaz admini SUPER_ADMIN endpointlariga kira olmaydi (403) */
    @Test
    void adminCannotAccessSuperAdminEndpoints() throws Exception {
        mockMvc.perform(get("/api/v1/centers").header(AUTH, bearer(adminAToken)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));
    }

    /** Bloklangan foydalanuvchi tizimga kira olmaydi (403) */
    @Test
    void blockedUserCannotLogin() throws Exception {
        String phone = "+998901000091";
        Long teacherId = createUser(adminAToken, "Blok", "Ustoz", phone, "TEACHER");
        mockMvc.perform(patch("/api/v1/users/{id}/status", teacherId)
                        .header(AUTH, bearer(adminAToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"BLOCKED\"}"))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("phone", phone, "password", PASSWORD))))
                .andExpect(status().isForbidden());
    }

    /** "Bearer <token>" sarlavha qiymatini yasaydi */
    private String bearer(String token) {
        return "Bearer " + token;
    }

    /** Login qilib, access tokenni qaytaradi */
    private String login(String phone, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("phone", phone, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        return JsonPath.read(result.getResponse().getContentAsString(), "$.data.accessToken");
    }

    /** SUPER_ADMIN nomidan markaz va uning adminini yaratadi */
    private void createCenter(String superToken, String name, String adminPhone) throws Exception {
        Map<String, String> body = Map.of(
                "name", name,
                "adminFirstName", "Admin",
                "adminLastName", name.replace(" ", ""),
                "adminPhone", adminPhone,
                "adminPassword", PASSWORD);
        mockMvc.perform(post("/api/v1/centers")
                        .header(AUTH, bearer(superToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated());
    }

    /** Admin nomidan foydalanuvchi yaratib, uning id'sini qaytaradi */
    private Long createUser(String adminToken, String firstName, String lastName,
                            String phone, String role) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/users")
                        .header(AUTH, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(userJson(firstName, lastName, phone, role)))
                .andExpect(status().isCreated())
                .andReturn();
        Number id = JsonPath.read(result.getResponse().getContentAsString(), "$.data.id");
        return id.longValue();
    }

    /** Foydalanuvchi yaratish so'rovi JSON matnini yasaydi */
    private String userJson(String firstName, String lastName, String phone, String role) throws Exception {
        return objectMapper.writeValueAsString(Map.of(
                "firstName", firstName,
                "lastName", lastName,
                "phone", phone,
                "password", PASSWORD,
                "role", role));
    }
}
