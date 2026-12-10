package com.edutrack.attendance;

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
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Darslar va davomat oqimini haqiqiy PostgreSQL bilan tekshiradi: belgilash, foiz, ruxsatlar, avtomatik darslar. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Testcontainers
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class AttendanceFlowTest {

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

    /** Asosiy markaz admini telefoni */
    private static final String ADMIN_PHONE = "+998904000001";

    /** Boshqa markaz admini telefoni */
    private static final String OTHER_ADMIN_PHONE = "+998904000002";

    /** Noyob telefon va nomlar yasash uchun hisoblagich */
    private final AtomicInteger counter = new AtomicInteger(5_000_000);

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
    private String otherAdminToken;
    private String teacher1Token;
    private String teacher2Token;

    /** Asosiy markaz id'si, birinchi o'qituvchi id'si va umumiy kurs id'si */
    private Long centerId;
    private Long teacher1Id;
    private Long courseId;

    /** Barcha testlardan oldin bir marta: ikki markaz, ikki o'qituvchi va kurs yaratadi */
    @BeforeAll
    void setUp() throws Exception {
        superToken = login(SUPER_PHONE, SUPER_PASSWORD);
        centerId = createCenter("Markaz E", ADMIN_PHONE);
        createCenter("Markaz F", OTHER_ADMIN_PHONE);
        adminToken = login(ADMIN_PHONE, PASSWORD);
        otherAdminToken = login(OTHER_ADMIN_PHONE, PASSWORD);
        teacher1Id = createUser(adminToken, "Ustoz", "Birinchi", "TEACHER");
        teacher1Token = login(phoneById.get(teacher1Id), PASSWORD);
        Long teacher2Id = createUser(adminToken, "Ustoz", "Ikkinchi", "TEACHER");
        teacher2Token = login(phoneById.get(teacher2Id), PASSWORD);
        courseId = createCourse();
    }

    /** O'qituvchi dars yaratadi; shu sanaga ikkinchi dars 409 beradi */
    @Test
    void duplicateLessonDateIsRejected() throws Exception {
        Long groupId = createGroup(10, AppTime.today().minusDays(30), AppTime.today().plusDays(60));
        createLesson(teacher1Token, groupId, AppTime.today());
        mockMvc.perform(post("/api/v1/groups/{id}/lessons", groupId)
                        .header(AUTH, bearer(teacher1Token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"lessonDate\":\"" + AppTime.today() + "\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CONFLICT"));
    }

    /** Davomat belgilanadi, qayta belgilash yangilaydi (yangi yozuv yaratmaydi) */
    @Test
    void marksAndRemarksAttendanceWithoutDuplicates() throws Exception {
        Long groupId = createGroup(10, AppTime.today().minusDays(30), AppTime.today().plusDays(60));
        Long s1 = enrolledStudent(groupId);
        Long s2 = enrolledStudent(groupId);
        Long s3 = enrolledStudent(groupId);
        Long lessonId = createLesson(teacher1Token, groupId, AppTime.today());

        Map<Long, String> first = new LinkedHashMap<>();
        first.put(s1, "PRESENT");
        first.put(s2, "LATE");
        first.put(s3, "ABSENT");
        List<String> statuses = statusesOf(mark(teacher1Token, lessonId, first).andExpect(status().isOk()));
        assertThat(statuses).containsExactlyInAnyOrder("PRESENT", "LATE", "ABSENT");

        // Uchinchi o'quvchini qayta belgilaymiz: yozuvlar soni 3 ta qoladi
        statuses = statusesOf(mark(teacher1Token, lessonId, Map.of(s3, "PRESENT")).andExpect(status().isOk()));
        assertThat(statuses).containsExactlyInAnyOrder("PRESENT", "LATE", "PRESENT");
    }

    /** Guruhda bo'lmagan o'quvchi va takrorlangan o'quvchi 400 beradi */
    @Test
    void markingRejectsOutsiderAndDuplicates() throws Exception {
        Long groupId = createGroup(10, AppTime.today().minusDays(30), AppTime.today().plusDays(60));
        Long member = enrolledStudent(groupId);
        Long outsider = createStudent();
        Long lessonId = createLesson(teacher1Token, groupId, AppTime.today());

        mark(teacher1Token, lessonId, Map.of(outsider, "PRESENT"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));

        String duplicated = "{\"records\":[{\"studentId\":" + member + ",\"status\":\"PRESENT\"},"
                + "{\"studentId\":" + member + ",\"status\":\"ABSENT\"}]}";
        mockMvc.perform(post("/api/v1/lessons/{id}/attendance", lessonId)
                        .header(AUTH, bearer(teacher1Token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(duplicated))
                .andExpect(status().isBadRequest());
    }

    /** Kelajakdagi dars uchun davomat belgilab bo'lmaydi */
    @Test
    void futureLessonCannotBeMarked() throws Exception {
        Long groupId = createGroup(10, AppTime.today().minusDays(30), AppTime.today().plusDays(60));
        Long student = enrolledStudent(groupId);
        Long futureLesson = createLesson(teacher1Token, groupId, AppTime.today().plusDays(7));
        mark(teacher1Token, futureLesson, Map.of(student, "PRESENT"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    /** Begona o'qituvchi dars yarata/belgilay olmaydi (404), admin belgilay olmaydi (403) */
    @Test
    void foreignTeacherAndAdminCannotMark() throws Exception {
        Long groupId = createGroup(10, AppTime.today().minusDays(30), AppTime.today().plusDays(60));
        Long student = enrolledStudent(groupId);
        Long lessonId = createLesson(teacher1Token, groupId, AppTime.today());

        mark(teacher2Token, lessonId, Map.of(student, "PRESENT")).andExpect(status().isNotFound());
        mockMvc.perform(post("/api/v1/groups/{id}/lessons", groupId)
                        .header(AUTH, bearer(teacher2Token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"lessonDate\":\"" + AppTime.today().minusDays(1) + "\"}"))
                .andExpect(status().isNotFound());
        mark(adminToken, lessonId, Map.of(student, "PRESENT"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));
    }

    /** O'quvchi o'z foizini ko'radi: 2 bor, 1 kech, 1 yo'q => (2 + 0.5) / 4 = 62.5%; boshqa o'quvchi ko'ra olmaydi */
    @Test
    void studentSeesOwnPercentAndOthersAreHidden() throws Exception {
        Long groupId = createGroup(10, AppTime.today().minusDays(30), AppTime.today().plusDays(60));
        Long s1 = enrolledStudent(groupId);
        Long s2 = enrolledStudent(groupId);
        String[] statuses = {"PRESENT", "PRESENT", "LATE", "ABSENT"};
        for (int i = 0; i < statuses.length; i++) {
            Long lessonId = createLesson(teacher1Token, groupId, AppTime.today().minusDays(i + 1));
            mark(teacher1Token, lessonId, Map.of(s1, statuses[i])).andExpect(status().isOk());
        }
        String s1Token = login(phoneById.get(s1), PASSWORD);
        String s2Token = login(phoneById.get(s2), PASSWORD);

        mockMvc.perform(get("/api/v1/students/{id}/attendance", s1).header(AUTH, bearer(s1Token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.presentCount").value(2))
                .andExpect(jsonPath("$.data.lateCount").value(1))
                .andExpect(jsonPath("$.data.absentCount").value(1))
                .andExpect(jsonPath("$.data.markedLessons").value(4))
                .andExpect(jsonPath("$.data.percent").value(62.5));
        mockMvc.perform(get("/api/v1/students/{id}/attendance", s1).header(AUTH, bearer(s2Token)))
                .andExpect(status().isNotFound());
        // O'qituvchi o'z guruhi o'quvchisini ko'radi
        mockMvc.perform(get("/api/v1/students/{id}/attendance", s1).header(AUTH, bearer(teacher1Token)))
                .andExpect(status().isOk());
    }

    /** Ota-ona farzandi davomatini ko'radi; PARENT_PORTAL o'chirilsa 403 FEATURE_DISABLED */
    @Test
    void parentAccessFollowsPortalFeature() throws Exception {
        Long groupId = createGroup(10, AppTime.today().minusDays(30), AppTime.today().plusDays(60));
        Long child = enrolledStudent(groupId);
        Long parent = createUser(adminToken, "Ota", "Ona" + counter.incrementAndGet(), "PARENT");
        mockMvc.perform(post("/api/v1/students/{s}/parents/{p}", child, parent).header(AUTH, bearer(adminToken)))
                .andExpect(status().isCreated());
        String parentToken = login(phoneById.get(parent), PASSWORD);

        mockMvc.perform(get("/api/v1/students/{id}/attendance", child).header(AUTH, bearer(parentToken)))
                .andExpect(status().isOk());

        setParentPortal(false);
        try {
            mockMvc.perform(get("/api/v1/students/{id}/attendance", child).header(AUTH, bearer(parentToken)))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.code").value("FEATURE_DISABLED"));
        } finally {
            setParentPortal(true);
        }
    }

    /** Boshqa markaz admini bu markaz darsi davomatini ko'ra olmaydi */
    @Test
    void otherCenterAdminCannotSeeLessonAttendance() throws Exception {
        Long groupId = createGroup(10, AppTime.today().minusDays(30), AppTime.today().plusDays(60));
        Long lessonId = createLesson(teacher1Token, groupId, AppTime.today());
        mockMvc.perform(get("/api/v1/lessons/{id}/attendance", lessonId).header(AUTH, bearer(otherAdminToken)))
                .andExpect(status().isNotFound());
    }

    /** Jadval (dushanba) asosida 4 haftada 4 ta dars yaratiladi; qayta chaqirilsa yangi dars qo'shilmaydi */
    @Test
    void generatedLessonsFollowScheduleAndAreIdempotent() throws Exception {
        Long groupId = createGroup(10, LocalDate.of(2027, 1, 10), LocalDate.of(2027, 6, 10));
        LocalDate monday = LocalDate.of(2027, 3, 1).with(TemporalAdjusters.nextOrSame(DayOfWeek.MONDAY));
        String body = "{\"from\":\"" + monday + "\",\"to\":\"" + monday.plusDays(27) + "\"}";

        mockMvc.perform(post("/api/v1/groups/{id}/lessons/generate", groupId)
                        .header(AUTH, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.length()").value(4));
        mockMvc.perform(post("/api/v1/groups/{id}/lessons/generate", groupId)
                        .header(AUTH, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.length()").value(0));
        // O'qituvchi avtomatik yaratish huquqiga ega emas
        mockMvc.perform(post("/api/v1/groups/{id}/lessons/generate", groupId)
                        .header(AUTH, bearer(teacher1Token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isForbidden());
    }

    /** "Bearer <token>" sarlavha qiymatini yasaydi */
    private String bearer(String token) {
        return "Bearer " + token;
    }

    /** Keyingi noyob telefon raqamini yasaydi (+99890 + 7 raqam) */
    private String nextPhone() {
        return String.format("+99890%07d", counter.incrementAndGet());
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
    private Long createCenter(String name, String adminPhone) throws Exception {
        Map<String, String> body = Map.of(
                "name", name,
                "adminFirstName", "Admin",
                "adminLastName", name.replace(" ", ""),
                "adminPhone", adminPhone,
                "adminPassword", PASSWORD);
        MvcResult result = mockMvc.perform(post("/api/v1/centers")
                        .header(AUTH, bearer(superToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andReturn();
        return idOf(result);
    }

    /** SUPER_ADMIN nomidan asosiy markazda ota-ona kabinetini yoqadi yoki o'chiradi */
    private void setParentPortal(boolean enabled) throws Exception {
        mockMvc.perform(put("/api/v1/centers/{id}/features", centerId)
                        .header(AUTH, bearer(superToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"features\":{\"PARENT_PORTAL\":" + enabled + "}}"))
                .andExpect(status().isOk());
    }

    /** Asosiy markazda foydalanuvchi yaratib, id'sini qaytaradi (telefon eslab qolinadi) */
    private Long createUser(String token, String firstName, String lastName, String role) throws Exception {
        String phone = nextPhone();
        String body = objectMapper.writeValueAsString(Map.of(
                "firstName", firstName, "lastName", lastName, "phone", phone,
                "password", PASSWORD, "role", role));
        MvcResult result = mockMvc.perform(post("/api/v1/users")
                        .header(AUTH, bearer(token))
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
        return createUser(adminToken, "Talaba", "Raqam" + counter.incrementAndGet(), "STUDENT");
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

    /** Birinchi o'qituvchi uchun dushanba kuni jadvalli guruh yaratadi */
    private Long createGroup(int maxStudents, LocalDate start, LocalDate end) throws Exception {
        Map<String, Object> body = Map.of(
                "courseId", courseId,
                "teacherId", teacher1Id,
                "name", "Guruh " + counter.incrementAndGet(),
                "startDate", start.toString(),
                "endDate", end.toString(),
                "maxStudents", maxStudents,
                "schedule", List.of(Map.of("dayOfWeek", "MONDAY", "startTime", "09:00", "endTime", "10:30")));
        MvcResult result = mockMvc.perform(post("/api/v1/groups")
                        .header(AUTH, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andReturn();
        return idOf(result);
    }

    /** Berilgan sanada dars yaratib (201 kutiladi), id'sini qaytaradi */
    private Long createLesson(String token, Long groupId, LocalDate date) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/groups/{id}/lessons", groupId)
                        .header(AUTH, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"lessonDate\":\"" + date + "\"}"))
                .andExpect(status().isCreated())
                .andReturn();
        return idOf(result);
    }

    /** Darsga davomat belgilaydi (o'quvchi id'si -> holat), natijani tekshirish uchun qaytaradi */
    private ResultActions mark(String token, Long lessonId, Map<Long, String> statusByStudent) throws Exception {
        List<Map<String, Object>> records = statusByStudent.entrySet().stream()
                .map(e -> Map.<String, Object>of("studentId", e.getKey(), "status", e.getValue()))
                .toList();
        return mockMvc.perform(post("/api/v1/lessons/{id}/attendance", lessonId)
                .header(AUTH, bearer(token))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("records", records))));
    }

    /** Davomat javobidagi barcha status qiymatlarini ro'yxat qilib oladi */
    private List<String> statusesOf(ResultActions actions) throws Exception {
        return JsonPath.read(actions.andReturn().getResponse().getContentAsString(), "$.data[*].status");
    }

    /** Javobdagi data.id qiymatini Long qilib oladi */
    private Long idOf(MvcResult result) throws Exception {
        Number id = JsonPath.read(result.getResponse().getContentAsString(), "$.data.id");
        return id.longValue();
    }
}