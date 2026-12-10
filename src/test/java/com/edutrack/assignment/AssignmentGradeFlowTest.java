package com.edutrack.assignment;

import com.edutrack.common.time.AppTime;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Vazifalar, topshirish (fayl bilan), baholar va o'rtacha bahoni haqiqiy PostgreSQL bilan tekshiradi. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Testcontainers
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class AssignmentGradeFlowTest {

    /** Testlar uchun vaqtincha PostgreSQL konteyneri */
    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    /** Authorization sarlavhasi nomi */
    private static final String AUTH = "Authorization";

    /** Super admin ma'lumotlari (application-test.yaml bilan bir xil) */
    private static final String SUPER_PHONE = "+998900000000";
    private static final String SUPER_PASSWORD = "SuperParol123";

    /** Testdagi barcha oddiy foydalanuvchilar paroli */
    private static final String PASSWORD = "Parol12345";

    /** Markaz admini telefoni */
    private static final String ADMIN_PHONE = "+998906000001";

    /** Noyob telefon va nomlar yasash uchun hisoblagich */
    private final AtomicInteger counter = new AtomicInteger(7_000_000);

    /** Foydalanuvchi id'si -> telefon (keyin login qilish uchun) */
    private final Map<Long, String> phoneById = new ConcurrentHashMap<>();

    /** HTTP so'rovlarni yuboruvchi vosita */
    @Autowired
    private MockMvc mockMvc;

    /** Obyektni JSON matnga aylantirish uchun */
    @Autowired
    private ObjectMapper objectMapper;

    /** Tokenlar */
    private String superToken;
    private String adminToken;
    private String teacher1Token;
    private String teacher2Token;

    /** Markaz id'si, birinchi o'qituvchi id'si va umumiy kurs id'si */
    private Long centerId;
    private Long teacher1Id;
    private Long courseId;

    /** Barcha testlardan oldin bir marta: markaz, ikki o'qituvchi va kurs yaratadi */
    @BeforeAll
    void setUp() throws Exception {
        superToken = login(SUPER_PHONE, SUPER_PASSWORD);
        centerId = createCenter();
        adminToken = login(ADMIN_PHONE, PASSWORD);
        teacher1Id = createUser("Ustoz", "Birinchi", "TEACHER");
        teacher1Token = tokenOf(teacher1Id);
        teacher2Token = tokenOf(createUser("Ustoz", "Ikkinchi", "TEACHER"));
        courseId = createCourse();
    }

    /** Vazifani faqat o'z guruhining o'qituvchisi yaratadi; faqat guruh a'zolari ko'radi */
    @Test
    void onlyGroupMembersSeeAssignments() throws Exception {
        Long groupId = createGroup();
        Long member = enrolledStudent(groupId);
        String outsiderToken = tokenOf(createStudent());
        Long assignmentId = createAssignment(teacher1Token, groupId, "10", "1", Instant.now().plus(7, ChronoUnit.DAYS));

        mockMvc.perform(get("/api/v1/groups/{id}/assignments", groupId).header(AUTH, bearer(tokenOf(member))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content.length()").value(1));
        mockMvc.perform(get("/api/v1/assignments/{id}", assignmentId).header(AUTH, bearer(outsiderToken)))
                .andExpect(status().isNotFound());
        assignmentRequest(teacher2Token, groupId, "10", "1", Instant.now().plus(7, ChronoUnit.DAYS))
                .andExpect(status().isNotFound());
        assignmentRequest(tokenOf(member), groupId, "10", "1", Instant.now().plus(7, ChronoUnit.DAYS))
                .andExpect(status().isForbidden());
    }

    /** O'tib ketgan muddat bilan vazifa yaratib bo'lmaydi (400) */
    @Test
    void pastDeadlineIsRejected() throws Exception {
        Long groupId = createGroup();
        assignmentRequest(teacher1Token, groupId, "10", "1", Instant.now().minus(1, ChronoUnit.DAYS))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    /** O'quvchi fayl bilan javob topshiradi, o'qituvchi yuklab oladi; boshqa o'quvchi ko'ra olmaydi */
    @Test
    void submissionFileCanBeDownloadedOnlyByAuthorizedUsers() throws Exception {
        Long groupId = createGroup();
        Long student = enrolledStudent(groupId);
        Long other = enrolledStudent(groupId);
        Long assignmentId = createAssignment(teacher1Token, groupId, "10", "1", Instant.now().plus(7, ChronoUnit.DAYS));
        byte[] content = "%PDF-test-content".getBytes(StandardCharsets.UTF_8);

        MvcResult result = submit(tokenOf(student), assignmentId, "Mening javobim",
                new MockMultipartFile("file", "javob.pdf", "application/pdf", content))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.hasFile").value(true))
                .andExpect(jsonPath("$.data.late").value(false))
                .andReturn();
        Long submissionId = idOf(result);

        MvcResult download = mockMvc.perform(get("/api/v1/submissions/{id}/file", submissionId)
                        .header(AUTH, bearer(teacher1Token)))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(download.getResponse().getContentAsByteArray()).isEqualTo(content);
        mockMvc.perform(get("/api/v1/submissions/{id}/file", submissionId).header(AUTH, bearer(tokenOf(other))))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/submissions/{id}/file", submissionId).header(AUTH, bearer(teacher2Token)))
                .andExpect(status().isNotFound());
    }

    /** Ruxsat etilmagan fayl turi va guruhda bo'lmagan o'quvchining topshirishi rad etiladi */
    @Test
    void disallowedFileTypeAndOutsiderAreRejected() throws Exception {
        Long groupId = createGroup();
        Long student = enrolledStudent(groupId);
        Long assignmentId = createAssignment(teacher1Token, groupId, "10", "1", Instant.now().plus(7, ChronoUnit.DAYS));

        submit(tokenOf(student), assignmentId, null,
                new MockMultipartFile("file", "virus.exe", "application/octet-stream", new byte[]{1, 2, 3}))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
        submit(tokenOf(student), assignmentId, null, null)
                .andExpect(status().isBadRequest());
        submit(tokenOf(createStudent()), assignmentId, "Men guruhda emasman", null)
                .andExpect(status().isNotFound());
    }

    /** Muddatgacha qayta topshirish bir xil yozuvni yangilaydi; baholangandan keyin 409 */
    @Test
    void resubmissionReplacesAndGradedSubmissionIsLocked() throws Exception {
        Long groupId = createGroup();
        Long student = enrolledStudent(groupId);
        String studentToken = tokenOf(student);
        Long assignmentId = createAssignment(teacher1Token, groupId, "10", "1", Instant.now().plus(7, ChronoUnit.DAYS));

        Long first = idOf(submit(studentToken, assignmentId, "v1", null).andExpect(status().isCreated()).andReturn());
        Long second = idOf(submit(studentToken, assignmentId, "v2", null).andExpect(status().isCreated()).andReturn());
        assertThat(second).isEqualTo(first);
        mockMvc.perform(get("/api/v1/assignments/{id}/submissions", assignmentId).header(AUTH, bearer(teacher1Token)))
                .andExpect(jsonPath("$.data.totalElements").value(1));

        grade(teacher1Token, first, "8").andExpect(status().isOk());
        submit(studentToken, assignmentId, "v3", null)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CONFLICT"));
    }

    /** Muddatdan keyingi birinchi topshirish "late" belgisi bilan qabul qilinadi, qayta topshirish esa rad etiladi */
    @Test
    void lateSubmissionIsFlaggedAndCannotBeResubmitted() throws Exception {
        Long groupId = createGroup();
        Long student = enrolledStudent(groupId);
        String studentToken = tokenOf(student);
        Long assignmentId = createAssignment(teacher1Token, groupId, "10", "1", Instant.now().plusSeconds(2));
        Thread.sleep(2500);

        submit(studentToken, assignmentId, "Kechikdim", null)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.late").value(true));
        submit(studentToken, assignmentId, "Yana urinib ko'raman", null)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DEADLINE_PASSED"));
    }

    /** Ball maksimaldan oshsa 400; begona o'qituvchi 404; o'quvchi baholay olmaydi 403 */
    @Test
    void gradingRulesAreEnforced() throws Exception {
        Long groupId = createGroup();
        Long student = enrolledStudent(groupId);
        Long assignmentId = createAssignment(teacher1Token, groupId, "10", "1", Instant.now().plus(7, ChronoUnit.DAYS));
        Long submissionId = idOf(submit(tokenOf(student), assignmentId, "Javob", null)
                .andExpect(status().isCreated()).andReturn());

        grade(teacher1Token, submissionId, "11").andExpect(status().isBadRequest());
        grade(teacher2Token, submissionId, "5").andExpect(status().isNotFound());
        grade(tokenOf(student), submissionId, "5").andExpect(status().isForbidden());
    }

    /** O'rtacha baho vazn bilan hisoblanadi; imtihon baholari qayta yuborilsa yangilanadi (takrorlanmaydi) */
    @Test
    void averageIsWeightedAndExamGradesAreUpserted() throws Exception {
        Long groupId = createGroup();
        Long s1 = enrolledStudent(groupId);
        Long s2 = enrolledStudent(groupId);
        String s1Token = tokenOf(s1);
        Long assignmentId = createAssignment(teacher1Token, groupId, "10", "1", Instant.now().plus(7, ChronoUnit.DAYS));
        Long submissionId = idOf(submit(s1Token, assignmentId, "Javob", null)
                .andExpect(status().isCreated()).andReturn());
        grade(teacher1Token, submissionId, "9").andExpect(status().isOk());

        // Imtihon: 100 dan 80, vazni 2. O'rtacha: (0.9 * 1 + 0.8 * 2) / 3 = 83.33%
        exam(teacher1Token, groupId, s1, "80", s2, "60").andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/students/{id}/grades", s1).header(AUTH, bearer(s1Token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.gradesCount").value(2))
                .andExpect(jsonPath("$.data.averagePercent").value(83.33));

        // Imtihonni qayta yuboramiz: baho yangilanadi, soni o'zgarmaydi. O'rtacha: (0.9 + 1.8) / 3 = 90%
        exam(teacher1Token, groupId, s1, "90", s2, "60").andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/students/{id}/grades", s1).header(AUTH, bearer(s1Token)))
                .andExpect(jsonPath("$.data.gradesCount").value(2))
                .andExpect(jsonPath("$.data.averagePercent").value(90.0));
    }

    /** O'quvchi boshqa o'quvchi baholarini ko'ra olmaydi (404) */
    @Test
    void studentCannotSeeOthersGrades() throws Exception {
        Long groupId = createGroup();
        Long s1 = enrolledStudent(groupId);
        Long s2 = enrolledStudent(groupId);
        mockMvc.perform(get("/api/v1/students/{id}/grades", s1).header(AUTH, bearer(tokenOf(s2))))
                .andExpect(status().isNotFound());
    }

    /** ASSIGNMENTS moduli o'chirilsa vazifa yaratib bo'lmaydi (403 FEATURE_DISABLED) */
    @Test
    void assignmentsFeatureFlagBlocksModule() throws Exception {
        Long groupId = createGroup();
        setFeature("ASSIGNMENTS", false);
        try {
            assignmentRequest(teacher1Token, groupId, "10", "1", Instant.now().plus(7, ChronoUnit.DAYS))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.code").value("FEATURE_DISABLED"));
        } finally {
            setFeature("ASSIGNMENTS", true);
        }
    }

    /** "Bearer <token>" sarlavha qiymatini yasaydi */
    private String bearer(String token) {
        return "Bearer " + token;
    }

    /** Keyingi noyob telefon raqamini yasaydi (+99890 + 7 raqam) */
    private String nextPhone() {
        return String.format("+99890%07d", counter.incrementAndGet());
    }

    /** Foydalanuvchi id'si bo'yicha login qilib, access tokenni qaytaradi */
    private String tokenOf(Long userId) throws Exception {
        return login(phoneById.get(userId), PASSWORD);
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

    /** SUPER_ADMIN nomidan markaz va admin yaratadi, markaz id'sini qaytaradi */
    private Long createCenter() throws Exception {
        Map<String, String> body = Map.of(
                "name", "Markaz G",
                "adminFirstName", "Admin",
                "adminLastName", "MarkazG",
                "adminPhone", ADMIN_PHONE,
                "adminPassword", PASSWORD);
        MvcResult result = mockMvc.perform(post("/api/v1/centers")
                        .header(AUTH, bearer(superToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andReturn();
        return idOf(result);
    }

    /** SUPER_ADMIN nomidan markazning modulini yoqadi yoki o'chiradi */
    private void setFeature(String feature, boolean enabled) throws Exception {
        mockMvc.perform(put("/api/v1/centers/{id}/features", centerId)
                        .header(AUTH, bearer(superToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"features\":{\"" + feature + "\":" + enabled + "}}"))
                .andExpect(status().isOk());
    }

    /** Markazda foydalanuvchi yaratib, id'sini qaytaradi (telefon eslab qolinadi) */
    private Long createUser(String firstName, String lastName, String role) throws Exception {
        String phone = nextPhone();
        String body = objectMapper.writeValueAsString(Map.of(
                "firstName", firstName, "lastName", lastName, "phone", phone,
                "password", PASSWORD, "role", role));
        MvcResult result = mockMvc.perform(post("/api/v1/users")
                        .header(AUTH, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();
        Long id = idOf(result);
        phoneById.put(id, phone);
        return id;
    }

    /** Yangi o'quvchi yaratadi (hali guruhga yozilmagan) */
    private Long createStudent() throws Exception {
        return createUser("Talaba", "Raqam" + counter.incrementAndGet(), "STUDENT");
    }

    /** Yangi o'quvchi yaratib, berilgan guruhga yozadi */
    private Long enrolledStudent(Long groupId) throws Exception {
        Long studentId = createStudent();
        mockMvc.perform(post("/api/v1/enrollments")
                        .header(AUTH, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("studentId", studentId, "groupId", groupId))))
                .andExpect(status().isCreated());
        return studentId;
    }

    /** Kurs yaratib, id'sini qaytaradi */
    private Long createCourse() throws Exception {
        String body = objectMapper.writeValueAsString(Map.of(
                "name", "Java backend", "description", "Test kursi", "price", 500000, "durationMonths", 6));
        MvcResult result = mockMvc.perform(post("/api/v1/courses")
                        .header(AUTH, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();
        return idOf(result);
    }

    /** Birinchi o'qituvchi uchun yangi guruh yaratadi */
    private Long createGroup() throws Exception {
        Map<String, Object> body = Map.of(
                "courseId", courseId,
                "teacherId", teacher1Id,
                "name", "Guruh " + counter.incrementAndGet(),
                "startDate", AppTime.today().minusDays(30).toString(),
                "endDate", LocalDate.now().plusDays(60).toString(),
                "maxStudents", 20,
                "schedule", List.of(Map.of("dayOfWeek", "MONDAY", "startTime", "09:00", "endTime", "10:30")));
        MvcResult result = mockMvc.perform(post("/api/v1/groups")
                        .header(AUTH, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andReturn();
        return idOf(result);
    }

    /** Vazifa yaratish so'rovini yuboradi va natijani tekshirish uchun qaytaradi */
    private ResultActions assignmentRequest(String token, Long groupId, String maxScore, String weight,
                                            Instant deadline) throws Exception {
        Map<String, Object> body = Map.of(
                "title", "Vazifa " + counter.incrementAndGet(),
                "description", "Test vazifasi",
                "deadline", deadline.toString(),
                "maxScore", new java.math.BigDecimal(maxScore),
                "weight", new java.math.BigDecimal(weight));
        return mockMvc.perform(post("/api/v1/groups/{id}/assignments", groupId)
                .header(AUTH, bearer(token))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    /** Vazifa yaratib (201 kutiladi), id'sini qaytaradi */
    private Long createAssignment(String token, Long groupId, String maxScore, String weight, Instant deadline)
            throws Exception {
        return idOf(assignmentRequest(token, groupId, maxScore, weight, deadline)
                .andExpect(status().isCreated()).andReturn());
    }

    /** Javob topshiradi (matn va/yoki fayl), natijani tekshirish uchun qaytaradi */
    private ResultActions submit(String token, Long assignmentId, String text, MockMultipartFile file)
            throws Exception {
        var request = multipart("/api/v1/assignments/{id}/submissions", assignmentId);
        request.header(AUTH, bearer(token));
        if (file != null) {
            request.file(file);
        }
        if (text != null) {
            request.param("text", text);
        }
        return mockMvc.perform(request);
    }

    /** Topshirishga baho qo'yadi */
    private ResultActions grade(String token, Long submissionId, String score) throws Exception {
        return mockMvc.perform(put("/api/v1/submissions/{id}/grade", submissionId)
                .header(AUTH, bearer(token))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"score\":" + score + ",\"comment\":\"yaxshi\"}"));
    }

    /** "Oraliq" nomli imtihon (maksimum 100, vazn 2) baholarini ikki o'quvchi uchun qo'yadi */
    private ResultActions exam(String token, Long groupId, Long s1, String score1, Long s2, String score2)
            throws Exception {
        String body = "{\"title\":\"Oraliq\",\"maxScore\":100,\"weight\":2,\"records\":["
                + "{\"studentId\":" + s1 + ",\"score\":" + score1 + "},"
                + "{\"studentId\":" + s2 + ",\"score\":" + score2 + "}]}";
        return mockMvc.perform(post("/api/v1/groups/{id}/exams/grades", groupId)
                .header(AUTH, bearer(token))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }

    /** Javobdagi data.id qiymatini Long qilib oladi */
    private Long idOf(MvcResult result) throws Exception {
        Number id = JsonPath.read(result.getResponse().getContentAsString(), "$.data.id");
        return id.longValue();
    }
}
