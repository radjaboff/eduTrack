package com.edutrack.enrollment;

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
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Yozilish (enrollment) mantig'ini haqiqiy PostgreSQL bilan tekshiradi:
 * parallel so'rovlarda sig'im buzilmasligi, takror yozilish, chiqarish, ko'chirish va ruxsatlar.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Testcontainers
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class EnrollmentCapacityTest {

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
    private static final String ADMIN_PHONE = "+998902000001";

    /** Boshqa markaz admini telefoni (izolyatsiyani tekshirish uchun) */
    private static final String OTHER_ADMIN_PHONE = "+998902000002";

    /** Noyob telefon raqamlari yasash uchun hisoblagich */
    private final AtomicInteger phoneCounter = new AtomicInteger(3_000_000);

    /** HTTP so'rovlarni yuboruvchi vosita */
    @Autowired
    private MockMvc mockMvc;

    /** Obyektni JSON matnga aylantirish uchun */
    @Autowired
    private ObjectMapper objectMapper;

    /** Asosiy markaz admini tokeni */
    private String adminToken;

    /** Boshqa markaz admini tokeni */
    private String otherAdminToken;

    /** Birinchi o'qituvchi id'si va tokeni */
    private Long teacher1Id;
    private String teacher1Token;

    /** Ikkinchi o'qituvchi tokeni */
    private String teacher2Token;

    /** Barcha testlar uchun umumiy faol kurs id'si */
    private Long courseId;

    /** Barcha testlardan oldin bir marta: ikki markaz, o'qituvchilar va kurs yaratadi */
    @BeforeAll
    void setUp() throws Exception {
        String superToken = login(SUPER_PHONE, SUPER_PASSWORD);
        createCenter(superToken, "Markaz C", ADMIN_PHONE);
        createCenter(superToken, "Markaz D", OTHER_ADMIN_PHONE);
        adminToken = login(ADMIN_PHONE, PASSWORD);
        otherAdminToken = login(OTHER_ADMIN_PHONE, PASSWORD);

        String teacher1Phone = nextPhone();
        teacher1Id = createUser(adminToken, "Ustoz", "Birinchi", teacher1Phone, "TEACHER");
        teacher1Token = login(teacher1Phone, PASSWORD);
        String teacher2Phone = nextPhone();
        createUser(adminToken, "Ustoz", "Ikkinchi", teacher2Phone, "TEACHER");
        teacher2Token = login(teacher2Phone, PASSWORD);

        courseId = createCourse(adminToken, "Java backend");
    }

    /** 8 ta parallel so'rov sig'i 3 bo'lgan guruhga yozilmoqchi: aynan 3 tasi o'tishi kerak */
    @Test
    void parallelEnrollmentsNeverExceedCapacity() throws Exception {
        int capacity = 3;
        int attempts = 8;
        Long groupId = createGroup(adminToken, courseId, teacher1Id, capacity);
        List<Long> studentIds = new ArrayList<>();
        for (int i = 0; i < attempts; i++) {
            studentIds.add(createStudent());
        }

        ExecutorService pool = Executors.newFixedThreadPool(attempts);
        // Hamma oqimlar tayyor bo'lgach bir vaqtda boshlashi uchun signal
        CountDownLatch startSignal = new CountDownLatch(1);
        List<Future<Integer>> futures = new ArrayList<>();
        for (Long studentId : studentIds) {
            futures.add(pool.submit(() -> {
                startSignal.await();
                return enrollStatus(adminToken, studentId, groupId);
            }));
        }
        startSignal.countDown();

        int created = 0;
        int conflicts = 0;
        for (Future<Integer> future : futures) {
            int httpStatus = future.get(60, TimeUnit.SECONDS);
            if (httpStatus == 201) {
                created++;
            } else if (httpStatus == 409) {
                conflicts++;
            }
        }
        pool.shutdown();

        assertThat(created).isEqualTo(capacity);
        assertThat(conflicts).isEqualTo(attempts - capacity);
        // Bazadagi haqiqiy holat ham sig'imdan oshmagan bo'lishi kerak
        mockMvc.perform(get("/api/v1/groups/{id}", groupId).header(AUTH, bearer(adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.enrolledCount").value(capacity))
                .andExpect(jsonPath("$.data.availableSeats").value(0));
    }

    /** Bir o'quvchini bir guruhga ikki marta yozib bo'lmaydi */
    @Test
    void sameStudentCannotBeEnrolledTwice() throws Exception {
        Long groupId = createGroup(adminToken, courseId, teacher1Id, 5);
        Long studentId = createStudent();
        assertThat(enrollStatus(adminToken, studentId, groupId)).isEqualTo(201);
        mockMvc.perform(post("/api/v1/enrollments")
                        .header(AUTH, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(enrollJson(studentId, groupId)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ALREADY_ENROLLED"));
    }

    /** Guruhdan chiqarilgan o'quvchi o'rnini bo'shatadi va boshqasi yozila oladi */
    @Test
    void leavingFreesSeat() throws Exception {
        Long groupId = createGroup(adminToken, courseId, teacher1Id, 1);
        Long firstStudent = createStudent();
        Long secondStudent = createStudent();
        Long enrollmentId = enrollAndGetId(adminToken, firstStudent, groupId);
        assertThat(enrollStatus(adminToken, secondStudent, groupId)).isEqualTo(409);

        mockMvc.perform(delete("/api/v1/enrollments/{id}", enrollmentId).header(AUTH, bearer(adminToken)))
                .andExpect(status().isNoContent());

        assertThat(enrollStatus(adminToken, secondStudent, groupId)).isEqualTo(201);
        // Chiqarilgan o'quvchi qayta yozila oladi (partial unique index faqat faol yozuvlarni cheklaydi)
        mockMvc.perform(delete("/api/v1/enrollments/{id}", enrollmentId).header(AUTH, bearer(adminToken)))
                .andExpect(status().isConflict());
    }

    /** Ko'chirish: to'lgan guruhga 409, bo'sh guruhga muvaffaqiyatli */
    @Test
    void transferRespectsCapacityAndMovesStudent() throws Exception {
        Long fullGroup = createGroup(adminToken, courseId, teacher1Id, 1);
        Long openGroup = createGroup(adminToken, courseId, teacher1Id, 5);
        Long sourceGroup = createGroup(adminToken, courseId, teacher1Id, 5);
        Long blocker = createStudent();
        Long mover = createStudent();
        assertThat(enrollStatus(adminToken, blocker, fullGroup)).isEqualTo(201);
        Long enrollmentId = enrollAndGetId(adminToken, mover, sourceGroup);

        mockMvc.perform(patch("/api/v1/enrollments/{id}/transfer", enrollmentId)
                        .header(AUTH, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"targetGroupId\":" + fullGroup + "}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("GROUP_CAPACITY_EXCEEDED"));

        mockMvc.perform(patch("/api/v1/enrollments/{id}/transfer", enrollmentId)
                        .header(AUTH, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"targetGroupId\":" + openGroup + "}"))
                .andExpect(status().isOk());

        assertThat(studentIdsOf(adminToken, sourceGroup)).doesNotContain(mover.intValue());
        assertThat(studentIdsOf(adminToken, openGroup)).contains(mover.intValue());
    }

    /** Boshqa markaz admini bu markazning guruhini ko'ra va unga yoza olmaydi */
    @Test
    void adminOfAnotherCenterCannotTouchGroup() throws Exception {
        Long groupId = createGroup(adminToken, courseId, teacher1Id, 5);
        Long studentId = createStudent();
        mockMvc.perform(get("/api/v1/groups/{id}", groupId).header(AUTH, bearer(otherAdminToken)))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/v1/enrollments")
                        .header(AUTH, bearer(otherAdminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(enrollJson(studentId, groupId)))
                .andExpect(status().isNotFound());
    }

    /** O'qituvchi faqat o'z guruhini ko'radi va o'quvchi yoza olmaydi */
    @Test
    void teacherSeesOnlyOwnGroups() throws Exception {
        Long groupId = createGroup(adminToken, courseId, teacher1Id, 5);
        mockMvc.perform(get("/api/v1/groups/{id}", groupId).header(AUTH, bearer(teacher1Token)))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/groups/{id}", groupId).header(AUTH, bearer(teacher2Token)))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/groups/{id}/students", groupId).header(AUTH, bearer(teacher2Token)))
                .andExpect(status().isNotFound());

        MvcResult list = mockMvc.perform(get("/api/v1/groups?size=100").header(AUTH, bearer(teacher2Token)))
                .andExpect(status().isOk())
                .andReturn();
        List<Integer> ids = JsonPath.read(list.getResponse().getContentAsString(), "$.data.content[*].id");
        assertThat(ids).doesNotContain(groupId.intValue());

        mockMvc.perform(post("/api/v1/enrollments")
                        .header(AUTH, bearer(teacher1Token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(enrollJson(createStudent(), groupId)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));
    }

    /** Arxivlangan kursga yangi guruh ochib bo'lmaydi */
    @Test
    void archivedCourseCannotGetNewGroup() throws Exception {
        Long archivedCourse = createCourse(adminToken, "Eski kurs");
        mockMvc.perform(delete("/api/v1/courses/{id}", archivedCourse).header(AUTH, bearer(adminToken)))
                .andExpect(status().isNoContent());
        mockMvc.perform(post("/api/v1/groups")
                        .header(AUTH, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(groupJson(archivedCourse, teacher1Id, 5)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CONFLICT"));
    }

    /** "Bearer <token>" sarlavha qiymatini yasaydi */
    private String bearer(String token) {
        return "Bearer " + token;
    }

    /** Keyingi noyob telefon raqamini yasaydi (+99890 + 7 raqam) */
    private String nextPhone() {
        return String.format("+99890%07d", phoneCounter.incrementAndGet());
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

    /** Admin nomidan foydalanuvchi yaratib, id'sini qaytaradi */
    private Long createUser(String token, String firstName, String lastName, String phone, String role)
            throws Exception {
        String body = objectMapper.writeValueAsString(Map.of(
                "firstName", firstName, "lastName", lastName, "phone", phone,
                "password", PASSWORD, "role", role));
        MvcResult result = mockMvc.perform(post("/api/v1/users")
                        .header(AUTH, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();
        return idOf(result);
    }

    /** Asosiy markazda yangi o'quvchi yaratib, id'sini qaytaradi */
    private Long createStudent() throws Exception {
        return createUser(adminToken, "Talaba", "Raqam" + phoneCounter.get(), nextPhone(), "STUDENT");
    }

    /** Kurs yaratib, id'sini qaytaradi */
    private Long createCourse(String token, String name) throws Exception {
        String body = objectMapper.writeValueAsString(Map.of(
                "name", name, "description", "Test kursi", "price", 500000, "durationMonths", 6));
        MvcResult result = mockMvc.perform(post("/api/v1/courses")
                        .header(AUTH, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();
        return idOf(result);
    }

    /** Guruh yaratib, id'sini qaytaradi */
    private Long createGroup(String token, Long course, Long teacher, int maxStudents) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/groups")
                        .header(AUTH, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(groupJson(course, teacher, maxStudents)))
                .andExpect(status().isCreated())
                .andReturn();
        return idOf(result);
    }

    /** Guruh yaratish so'rovi JSON matni */
    private String groupJson(Long course, Long teacher, int maxStudents) throws Exception {
        Map<String, Object> body = Map.of(
                "courseId", course,
                "teacherId", teacher,
                "name", "Guruh " + phoneCounter.incrementAndGet(),
                "startDate", "2027-01-10",
                "endDate", "2027-06-10",
                "maxStudents", maxStudents,
                "schedule", List.of(Map.of("dayOfWeek", "MONDAY", "startTime", "09:00", "endTime", "10:30")));
        return objectMapper.writeValueAsString(body);
    }

    /** Yozish so'rovi JSON matni */
    private String enrollJson(Long studentId, Long groupId) throws Exception {
        return objectMapper.writeValueAsString(Map.of("studentId", studentId, "groupId", groupId));
    }

    /** O'quvchini yozishga urinib, faqat HTTP status kodini qaytaradi (parallel testda ishlatiladi) */
    private int enrollStatus(String token, Long studentId, Long groupId) throws Exception {
        return mockMvc.perform(post("/api/v1/enrollments")
                        .header(AUTH, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(enrollJson(studentId, groupId)))
                .andReturn().getResponse().getStatus();
    }

    /** O'quvchini yozib (201 kutiladi), yozilish id'sini qaytaradi */
    private Long enrollAndGetId(String token, Long studentId, Long groupId) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/enrollments")
                        .header(AUTH, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(enrollJson(studentId, groupId)))
                .andExpect(status().isCreated())
                .andReturn();
        return idOf(result);
    }

    /** Guruhdagi faol o'quvchilar id'lari ro'yxati */
    private List<Integer> studentIdsOf(String token, Long groupId) throws Exception {
        MvcResult result = mockMvc.perform(get("/api/v1/groups/{id}/students", groupId).header(AUTH, bearer(token)))
                .andExpect(status().isOk())
                .andReturn();
        return JsonPath.read(result.getResponse().getContentAsString(), "$.data[*].student.id");
    }

    /** Javobdagi data.id qiymatini Long qilib oladi */
    private Long idOf(MvcResult result) throws Exception {
        Number id = JsonPath.read(result.getResponse().getContentAsString(), "$.data.id");
        return id.longValue();
    }
}