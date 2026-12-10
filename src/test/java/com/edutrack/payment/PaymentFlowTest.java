package com.edutrack.payment;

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
import org.springframework.test.web.servlet.ResultActions;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** To'lovlar va qarzdorlikni haqiqiy PostgreSQL bilan tekshiradi. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Testcontainers
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class PaymentFlowTest {

    /** Testlar uchun vaqtincha PostgreSQL konteyneri */
    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    /** Super admin ma'lumotlari (application-test.yaml bilan bir xil) */
    private static final String SUPER_PHONE = "+998900000000";
    private static final String SUPER_PASSWORD = "SuperParol123";

    /** Asosiy markaz admini telefoni */
    private static final String ADMIN_PHONE = "+998907000001";

    /** Boshqa markaz admini telefoni */
    private static final String OTHER_ADMIN_PHONE = "+998907000002";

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
    private String teacherToken;

    /** Asosiy markaz, o'qituvchi va kurs (narxi 500 000, 6 oy) */
    private Long centerId;
    private Long teacherId;
    private Long courseId;

    /** Barcha testlardan oldin bir marta: ikki markaz, o'qituvchi va kurs yaratadi */
    @BeforeAll
    void setUp() throws Exception {
        api = new ApiClient(mockMvc, objectMapper);
        superToken = api.login(SUPER_PHONE, SUPER_PASSWORD);
        centerId = api.createCenter(superToken, "Markaz H", ADMIN_PHONE);
        api.createCenter(superToken, "Markaz I", OTHER_ADMIN_PHONE);
        adminToken = api.login(ADMIN_PHONE, ApiClient.PASSWORD);
        otherAdminToken = api.login(OTHER_ADMIN_PHONE, ApiClient.PASSWORD);
        teacherId = api.createUser(adminToken, "Ustoz", "Birinchi", "TEACHER");
        teacherToken = api.tokenOf(teacherId);
        courseId = api.createCourse(adminToken, 500000, 6);
    }

    /** To'lovlar qarzni kamaytiradi; ortiqcha to'lov qarzni manfiy qiladi */
    @Test
    void paymentsReduceDebtAndOverpaymentGoesNegative() throws Exception {
        Long groupId = api.createGroup(adminToken, courseId, teacherId, 10);
        Long studentId = api.enrolledStudent(adminToken, groupId);

        // Oylik hisob: bugun yozilgan, bitta oy = 500 000
        expectTotals(adminToken, studentId, 500000.0, 0.0, 500000.0);
        pay(studentId, groupId, "300000", "CASH").andExpect(status().isCreated());
        expectTotals(adminToken, studentId, 500000.0, 300000.0, 200000.0);
        pay(studentId, groupId, "200000", "CARD").andExpect(status().isCreated());
        expectTotals(adminToken, studentId, 500000.0, 500000.0, 0.0);
        pay(studentId, groupId, "100000", "TRANSFER").andExpect(status().isCreated());
        expectTotals(adminToken, studentId, 500000.0, 600000.0, -100000.0);
    }

    /** Bekor qilingan to'lov qarzga qaytadi; ikkinchi marta bekor qilish 404 */
    @Test
    void cancelledPaymentRestoresDebt() throws Exception {
        Long groupId = api.createGroup(adminToken, courseId, teacherId, 10);
        Long studentId = api.enrolledStudent(adminToken, groupId);
        Long paymentId = api.idOf(pay(studentId, groupId, "500000", "CASH").andExpect(status().isCreated()).andReturn());
        expectTotals(adminToken, studentId, 500000.0, 500000.0, 0.0);

        api.delete(adminToken, "/api/v1/payments/" + paymentId).andExpect(status().isNoContent());
        expectTotals(adminToken, studentId, 500000.0, 0.0, 500000.0);
        api.delete(adminToken, "/api/v1/payments/" + paymentId).andExpect(status().isNotFound());
    }

    /** Qarzdorlar ro'yxatida faqat qarzi bor o'quvchilar chiqadi */
    @Test
    void debtorsListContainsOnlyStudentsWithDebt() throws Exception {
        Long groupId = api.createGroup(adminToken, courseId, teacherId, 10);
        Long debtor = api.enrolledStudent(adminToken, groupId);
        Long payer = api.enrolledStudent(adminToken, groupId);
        pay(payer, groupId, "500000", "CASH").andExpect(status().isCreated());

        MvcResult result = api.get(adminToken, "/api/v1/payments/debtors?groupId=" + groupId)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andReturn();
        List<Integer> ids = JsonPath.read(result.getResponse().getContentAsString(), "$.data.content[*].student.id");
        assertThat(ids).containsExactly(debtor.intValue());
        api.get(adminToken, "/api/v1/payments/debtors?sort=bogus,asc").andExpect(status().isBadRequest());
    }

    /** To'lov qoidalari: summa, kelajak sanasi, noma'lum usul, yozilmagan o'quvchi */
    @Test
    void paymentRulesAreEnforced() throws Exception {
        Long groupId = api.createGroup(adminToken, courseId, teacherId, 10);
        Long studentId = api.enrolledStudent(adminToken, groupId);
        Long outsider = api.createStudent(adminToken);

        pay(studentId, groupId, "0", "CASH")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
        api.post(adminToken, "/api/v1/payments", Map.of("studentId", studentId, "groupId", groupId,
                        "amount", new BigDecimal("1000"), "method", "CASH",
                        "paidAt", Instant.now().plus(2, ChronoUnit.DAYS).toString()))
                .andExpect(status().isBadRequest());
        pay(studentId, groupId, "1000", "BITCOIN").andExpect(status().isBadRequest());
        pay(outsider, groupId, "1000", "CASH")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CONFLICT"));
        // O'qituvchi to'lov qabul qila olmaydi
        api.post(teacherToken, "/api/v1/payments", Map.of("studentId", studentId, "groupId", groupId,
                        "amount", new BigDecimal("1000"), "method", "CASH"))
                .andExpect(status().isForbidden());
    }

    /** Ro'yxat filtrlari (usul, sana) va noto'g'ri sana oralig'i */
    @Test
    void listFiltersWork() throws Exception {
        Long groupId = api.createGroup(adminToken, courseId, teacherId, 10);
        Long studentId = api.enrolledStudent(adminToken, groupId);
        pay(studentId, groupId, "1000", "CASH").andExpect(status().isCreated());
        pay(studentId, groupId, "2000", "CARD").andExpect(status().isCreated());
        String today = AppTime.today().toString();

        api.get(adminToken, "/api/v1/payments?studentId=" + studentId)
                .andExpect(jsonPath("$.data.totalElements").value(2));
        api.get(adminToken, "/api/v1/payments?studentId=" + studentId + "&method=CASH")
                .andExpect(jsonPath("$.data.totalElements").value(1));
        api.get(adminToken, "/api/v1/payments?studentId=" + studentId + "&from=" + today + "&to=" + today)
                .andExpect(jsonPath("$.data.totalElements").value(2));
        api.get(adminToken, "/api/v1/payments?from=2027-02-01&to=2027-01-01").andExpect(status().isBadRequest());
        api.get(adminToken, "/api/v1/payments?sort=bogus,asc").andExpect(status().isBadRequest());
    }

    /** O'quvchi faqat o'z qarzi va to'lovlarini ko'radi; boshqa o'quvchi 404, o'qituvchi 403 */
    @Test
    void studentSeesOnlyOwnDebtAndPayments() throws Exception {
        Long groupId = api.createGroup(adminToken, courseId, teacherId, 10);
        Long s1 = api.enrolledStudent(adminToken, groupId);
        Long s2 = api.enrolledStudent(adminToken, groupId);
        pay(s1, groupId, "100000", "CASH").andExpect(status().isCreated());
        String s1Token = api.tokenOf(s1);
        String s2Token = api.tokenOf(s2);

        api.get(s1Token, "/api/v1/students/" + s1 + "/debt").andExpect(status().isOk());
        api.get(s1Token, "/api/v1/students/" + s1 + "/payments")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalPaid").value(100000.0));
        api.get(s2Token, "/api/v1/students/" + s1 + "/debt").andExpect(status().isNotFound());
        api.get(s2Token, "/api/v1/students/" + s1 + "/payments").andExpect(status().isNotFound());
        api.get(teacherToken, "/api/v1/students/" + s1 + "/debt").andExpect(status().isForbidden());
    }

    /** Ota-ona farzandi qarzini ko'radi; PARENT_PORTAL o'chirilsa 403 FEATURE_DISABLED */
    @Test
    void parentAccessFollowsPortalFeature() throws Exception {
        Long groupId = api.createGroup(adminToken, courseId, teacherId, 10);
        Long child = api.enrolledStudent(adminToken, groupId);
        Long parent = api.createUser(adminToken, "Ota", "Ona", "PARENT");
        api.post(adminToken, "/api/v1/students/" + child + "/parents/" + parent, Map.of())
                .andExpect(status().isCreated());
        String parentToken = api.tokenOf(parent);

        api.get(parentToken, "/api/v1/students/" + child + "/debt").andExpect(status().isOk());
        setParentPortal(false);
        try {
            api.get(parentToken, "/api/v1/students/" + child + "/debt")
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.code").value("FEATURE_DISABLED"));
        } finally {
            setParentPortal(true);
        }
    }

    /** Darsbay hisobda faqat yozilgandan keyingi va bugungacha o'tgan darslar to'lanadi */
    @Test
    void perLessonModelChargesOnlyHeldLessonsSinceEnrollment() throws Exception {
        Long groupId = api.createGroup(adminToken, courseId, teacherId, 10);
        Long studentId = api.enrolledStudent(adminToken, groupId);
        setPaymentModel("PER_LESSON");
        try {
            // Hali dars yo'q: kutilgan summa 0
            expectTotals(adminToken, studentId, 0.0, 0.0, 0.0);
            api.createLesson(adminToken, groupId, AppTime.today());
            expectTotals(adminToken, studentId, 500000.0, 0.0, 500000.0);
            // Yozilishdan oldingi va kelajakdagi darslar hisobga kirmaydi
            api.createLesson(adminToken, groupId, AppTime.today().minusDays(1));
            api.createLesson(adminToken, groupId, AppTime.today().plusDays(1));
            expectTotals(adminToken, studentId, 500000.0, 0.0, 500000.0);
        } finally {
            setPaymentModel("MONTHLY");
        }
    }

    /** Boshqa markaz admini bu markaz o'quvchisi uchun to'lov qabul qila olmaydi va to'lovlarni ko'rmaydi */
    @Test
    void otherCenterAdminCannotUsePayments() throws Exception {
        Long groupId = api.createGroup(adminToken, courseId, teacherId, 10);
        Long studentId = api.enrolledStudent(adminToken, groupId);
        pay(studentId, groupId, "1000", "CASH").andExpect(status().isCreated());

        api.post(otherAdminToken, "/api/v1/payments", Map.of("studentId", studentId, "groupId", groupId,
                        "amount", new BigDecimal("1000"), "method", "CASH"))
                .andExpect(status().isNotFound());
        api.get(otherAdminToken, "/api/v1/payments?studentId=" + studentId)
                .andExpect(jsonPath("$.data.totalElements").value(0));
        api.get(otherAdminToken, "/api/v1/students/" + studentId + "/debt").andExpect(status().isNotFound());
    }

    /** To'lov qabul qilish so'rovini yuboradi */
    private ResultActions pay(Long studentId, Long groupId, String amount, String method) throws Exception {
        return api.post(adminToken, "/api/v1/payments", Map.of("studentId", studentId, "groupId", groupId,
                "amount", new BigDecimal(amount), "method", method));
    }

    /** O'quvchining jami kutilgan, to'langan va qarz summalarini tekshiradi */
    private void expectTotals(String token, Long studentId, double expected, double paid, double debt)
            throws Exception {
        api.get(token, "/api/v1/students/" + studentId + "/debt")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalExpected").value(expected))
                .andExpect(jsonPath("$.data.totalPaid").value(paid))
                .andExpect(jsonPath("$.data.totalDebt").value(debt));
    }

    /** Markazning to'lov turini o'zgartiradi (qolgan sozlamalar o'zgarmaydi) */
    private void setPaymentModel(String model) throws Exception {
        api.put(adminToken, "/api/v1/centers/current/settings", Map.of(
                        "paymentModel", model, "teacherSalaryModel", "PERCENT",
                        "lessonDurationMinutes", 90, "currency", "UZS", "lateWeight", 0.5))
                .andExpect(status().isOk());
    }

    /** SUPER_ADMIN nomidan ota-ona kabinetini yoqadi yoki o'chiradi */
    private void setParentPortal(boolean enabled) throws Exception {
        api.put(superToken, "/api/v1/centers/" + centerId + "/features",
                        Map.of("features", Map.of("PARENT_PORTAL", enabled)))
                .andExpect(status().isOk());
    }
}