package com.edutrack.support;

import com.edutrack.common.time.AppTime;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jayway.jsonpath.JsonPath;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Integratsiya testlari uchun yordamchi: tezkor HTTP so'rovlar va test ma'lumotlarini yaratish. */
public class ApiClient {

    /** Testda yaratiladigan barcha oddiy foydalanuvchilar paroli */
    public static final String PASSWORD = "Parol12345";

    /** Authorization sarlavhasi nomi */
    private static final String AUTH = "Authorization";

    /** HTTP so'rovlarni yuboruvchi vosita */
    private final MockMvc mockMvc;

    /** Obyektni JSON matnga aylantirish uchun */
    private final ObjectMapper objectMapper;

    /** Noyob telefon raqamlari va nomlar yasash uchun hisoblagich */
    private final AtomicInteger counter = new AtomicInteger(8_000_000);

    /** Foydalanuvchi id'si -> telefon (keyin login qilish uchun) */
    private final Map<Long, String> phoneById = new ConcurrentHashMap<>();

    /** Kerakli vositalar bilan yaratadi */
    public ApiClient(MockMvc mockMvc, ObjectMapper objectMapper) {
        this.mockMvc = mockMvc;
        this.objectMapper = objectMapper;
    }

    /** Keyingi noyob telefon raqamini yasaydi (+99890 va 7 raqam) */
    public String nextPhone() {
        return String.format("+99890%07d", counter.incrementAndGet());
    }

    /** POST so'rov (token null bo'lsa sarlavhasiz); tana matn yoki obyekt bo'lishi mumkin */
    public ResultActions post(String token, String path, Object body) throws Exception {
        return perform(MockMvcRequestBuilders.post(path).contentType(MediaType.APPLICATION_JSON).content(json(body)), token);
    }

    /** PUT so'rov */
    public ResultActions put(String token, String path, Object body) throws Exception {
        return perform(MockMvcRequestBuilders.put(path).contentType(MediaType.APPLICATION_JSON).content(json(body)), token);
    }

    /** GET so'rov (so'rov parametrlari yo'lga yoziladi) */
    public ResultActions get(String token, String path) throws Exception {
        return perform(MockMvcRequestBuilders.get(path), token);
    }

    /** DELETE so'rov */
    public ResultActions delete(String token, String path) throws Exception {
        return perform(MockMvcRequestBuilders.delete(path), token);
    }

    /** Login qilib, access tokenni qaytaradi */
    public String login(String phone, String password) throws Exception {
        MvcResult result = post(null, "/api/v1/auth/login", Map.of("phone", phone, "password", password))
                .andExpect(status().isOk()).andReturn();
        return JsonPath.read(result.getResponse().getContentAsString(), "$.data.accessToken");
    }

    /** Shu klient yaratgan foydalanuvchi uchun login qilib, tokenni qaytaradi */
    public String tokenOf(Long userId) throws Exception {
        return login(phoneById.get(userId), PASSWORD);
    }

    /** SUPER_ADMIN nomidan markaz va uning adminini yaratadi, markaz id'sini qaytaradi */
    public Long createCenter(String superToken, String name, String adminPhone) throws Exception {
        Map<String, String> body = Map.of(
                "name", name,
                "adminFirstName", "Admin",
                "adminLastName", name.replace(" ", ""),
                "adminPhone", adminPhone,
                "adminPassword", PASSWORD);
        return idOf(post(superToken, "/api/v1/centers", body).andExpect(status().isCreated()).andReturn());
    }

    /** Admin nomidan foydalanuvchi yaratib, id'sini qaytaradi (telefon eslab qolinadi) */
    public Long createUser(String adminToken, String firstName, String lastName, String role) throws Exception {
        String phone = nextPhone();
        Map<String, String> body = Map.of("firstName", firstName, "lastName", lastName, "phone", phone,
                "password", PASSWORD, "role", role);
        Long id = idOf(post(adminToken, "/api/v1/users", body).andExpect(status().isCreated()).andReturn());
        phoneById.put(id, phone);
        return id;
    }

    /** Yangi o'quvchi yaratadi (hali guruhga yozilmagan) */
    public Long createStudent(String adminToken) throws Exception {
        return createUser(adminToken, "Talaba", "Raqam" + counter.incrementAndGet(), "STUDENT");
    }

    /** Kurs yaratib, id'sini qaytaradi */
    public Long createCourse(String adminToken, int price, int durationMonths) throws Exception {
        Map<String, Object> body = Map.of("name", "Kurs " + counter.incrementAndGet(), "description", "Test kursi",
                "price", price, "durationMonths", durationMonths);
        return idOf(post(adminToken, "/api/v1/courses", body).andExpect(status().isCreated()).andReturn());
    }

    /** Dushanba kuni jadvalli guruh yaratadi (boshlanish: 30 kun oldin, tugash: 60 kundan keyin) */
    public Long createGroup(String adminToken, Long courseId, Long teacherId, int maxStudents) throws Exception {
        Map<String, Object> body = Map.of(
                "courseId", courseId,
                "teacherId", teacherId,
                "name", "Guruh " + counter.incrementAndGet(),
                "startDate", AppTime.today().minusDays(30).toString(),
                "endDate", AppTime.today().plusDays(60).toString(),
                "maxStudents", maxStudents,
                "schedule", List.of(Map.of("dayOfWeek", "MONDAY", "startTime", "09:00", "endTime", "10:30")));
        return idOf(post(adminToken, "/api/v1/groups", body).andExpect(status().isCreated()).andReturn());
    }

    /** O'qituvchi nomidan vazifa yaratadi (muddat 7 kundan keyin, maksimal ball 10, vazn 1), id'sini qaytaradi */
    public Long createAssignment(String teacherToken, Long groupId, String title) throws Exception {
        Map<String, Object> body = Map.of("title", title, "description", "Test",
                "deadline", Instant.now().plus(7, ChronoUnit.DAYS).toString(),
                "maxScore", new BigDecimal("10"), "weight", BigDecimal.ONE);
        return idOf(post(teacherToken, "/api/v1/groups/" + groupId + "/assignments", body)
                .andExpect(status().isCreated()).andReturn());
    }

    /** O'quvchi nomidan matnli javob topshiradi (multipart), topshirish id'sini qaytaradi */
    public Long submitText(String studentToken, Long assignmentId, String text) throws Exception {
        MvcResult result = mockMvc.perform(MockMvcRequestBuilders
                        .multipart("/api/v1/assignments/{id}/submissions", assignmentId)
                        .header(AUTH, "Bearer " + studentToken)
                        .param("text", text))
                .andExpect(status().isCreated())
                .andReturn();
        return idOf(result);
    }

    /** Yangi o'quvchi yaratib, berilgan guruhga yozadi, o'quvchi id'sini qaytaradi */
    public Long enrolledStudent(String adminToken, Long groupId) throws Exception {
        Long studentId = createStudent(adminToken);
        post(adminToken, "/api/v1/enrollments", Map.of("studentId", studentId, "groupId", groupId))
                .andExpect(status().isCreated());
        return studentId;
    }

    /** Berilgan sanada dars yaratib (201 kutiladi), id'sini qaytaradi */
    public Long createLesson(String token, Long groupId, LocalDate date) throws Exception {
        return idOf(post(token, "/api/v1/groups/" + groupId + "/lessons", Map.of("lessonDate", date.toString()))
                .andExpect(status().isCreated()).andReturn());
    }

    /** Javobdagi data.id qiymatini Long qilib oladi */
    public Long idOf(MvcResult result) throws Exception {
        Number id = JsonPath.read(result.getResponse().getContentAsString(), "$.data.id");
        return id.longValue();
    }

    /** Tokenni (bo'lsa) sarlavhaga qo'shib, so'rovni yuboradi */
    private ResultActions perform(MockHttpServletRequestBuilder request, String token) throws Exception {
        if (token != null) {
            request.header(AUTH, "Bearer " + token);
        }
        return mockMvc.perform(request);
    }

    /** Matn bo'lsa o'zini, boshqa obyekt bo'lsa JSON matnga aylantirib qaytaradi */
    private String json(Object body) throws Exception {
        return body instanceof String text ? text : objectMapper.writeValueAsString(body);
    }

    /** Shu klient yaratgan foydalanuvchining telefon raqami */
    public String phoneOf(Long userId) {
        return phoneById.get(userId);
    }
}