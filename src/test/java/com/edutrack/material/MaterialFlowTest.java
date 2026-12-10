package com.edutrack.material;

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
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.nio.charset.StandardCharsets;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Dars materiallarini haqiqiy PostgreSQL bilan tekshiradi: yuklash, ko'rish, yuklab olish, o'chirish, ruxsatlar. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Testcontainers
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class MaterialFlowTest {

    /** Testlar uchun vaqtincha PostgreSQL konteyneri */
    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    /** Super admin ma'lumotlari (application-test.yaml bilan bir xil) */
    private static final String SUPER_PHONE = "+998900000000";
    private static final String SUPER_PASSWORD = "SuperParol123";

    /** Markaz admini telefoni */
    private static final String ADMIN_PHONE = "+998908100001";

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
    private String teacher2Token;
    private Long centerId;
    private Long groupId;
    private String memberToken;
    private String outsiderToken;

    /** Barcha testlardan oldin bir marta: markaz, ikki o'qituvchi, guruh, a'zo va begona o'quvchi */
    @BeforeAll
    void setUp() throws Exception {
        api = new ApiClient(mockMvc, objectMapper);
        superToken = api.login(SUPER_PHONE, SUPER_PASSWORD);
        centerId = api.createCenter(superToken, "Markaz K", ADMIN_PHONE);
        adminToken = api.login(ADMIN_PHONE, ApiClient.PASSWORD);
        Long teacher1Id = api.createUser(adminToken, "Ustoz", "Birinchi", "TEACHER");
        teacher1Token = api.tokenOf(teacher1Id);
        teacher2Token = api.tokenOf(api.createUser(adminToken, "Ustoz", "Ikkinchi", "TEACHER"));
        Long courseId = api.createCourse(adminToken, 500000, 6);
        groupId = api.createGroup(adminToken, courseId, teacher1Id, 10);
        memberToken = api.tokenOf(api.enrolledStudent(adminToken, groupId));
        outsiderToken = api.tokenOf(api.createStudent(adminToken));
    }

    /** O'qituvchi yuklaydi; guruh a'zosi ro'yxatda ko'radi va aynan shu baytlarni yuklab oladi */
    @Test
    void teacherUploadsAndMemberDownloads() throws Exception {
        byte[] content = "%PDF-material".getBytes(StandardCharsets.UTF_8);
        Long materialId = api.idOf(upload(teacher1Token, groupId, "1-dars slaydlari", pdf("dars1.pdf", content))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.fileName").value("dars1.pdf"))
                .andExpect(jsonPath("$.data.uploadedBy.fullName").value("Ustoz Birinchi"))
                .andReturn());

        api.get(memberToken, "/api/v1/groups/" + groupId + "/materials")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].title").value("1-dars slaydlari"));
        MvcResult download = api.get(memberToken, "/api/v1/materials/" + materialId + "/download")
                .andExpect(status().isOk())
                .andReturn();
        assertThat(download.getResponse().getContentAsByteArray()).isEqualTo(content);
    }

    /** Guruhda bo'lmagan o'quvchi va begona o'qituvchi materialni ko'ra olmaydi (404) */
    @Test
    void outsidersCannotListOrDownload() throws Exception {
        Long materialId = api.idOf(upload(teacher1Token, groupId, "Yopiq material", pdf("a.pdf", new byte[]{1, 2}))
                .andExpect(status().isCreated()).andReturn());

        api.get(outsiderToken, "/api/v1/groups/" + groupId + "/materials").andExpect(status().isNotFound());
        api.get(outsiderToken, "/api/v1/materials/" + materialId + "/download").andExpect(status().isNotFound());
        api.get(teacher2Token, "/api/v1/groups/" + groupId + "/materials").andExpect(status().isNotFound());
    }

    /** Begona o'qituvchi yuklay olmaydi (404), o'quvchi yuklay olmaydi (403) */
    @Test
    void onlyGroupTeacherCanUpload() throws Exception {
        upload(teacher2Token, groupId, "Begona", pdf("b.pdf", new byte[]{1})).andExpect(status().isNotFound());
        upload(memberToken, groupId, "O'quvchi", pdf("c.pdf", new byte[]{1}))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));
    }

    /** Ruxsat etilmagan tur, fayl yo'qligi va bo'sh sarlavha 400 beradi */
    @Test
    void invalidUploadsAreRejected() throws Exception {
        upload(teacher1Token, groupId, "Virus", new MockMultipartFile("file", "x.exe", "application/octet-stream",
                new byte[]{1, 2, 3}))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
        upload(teacher1Token, groupId, "Faylsiz", null).andExpect(status().isBadRequest());
        upload(teacher1Token, groupId, "   ", pdf("d.pdf", new byte[]{1})).andExpect(status().isBadRequest());
    }

    /** O'chirish: o'quvchi 403, begona o'qituvchi 404, o'qituvchi 204 va keyin fayl 404; admin ham o'chira oladi */
    @Test
    void deleteRulesAreEnforced() throws Exception {
        Long first = api.idOf(upload(teacher1Token, groupId, "O'chiriladi", pdf("e.pdf", new byte[]{1}))
                .andExpect(status().isCreated()).andReturn());
        api.delete(memberToken, "/api/v1/materials/" + first).andExpect(status().isForbidden());
        api.delete(teacher2Token, "/api/v1/materials/" + first).andExpect(status().isNotFound());
        api.delete(teacher1Token, "/api/v1/materials/" + first).andExpect(status().isNoContent());
        api.get(memberToken, "/api/v1/materials/" + first + "/download").andExpect(status().isNotFound());

        Long second = api.idOf(upload(teacher1Token, groupId, "Admin o'chiradi", pdf("f.pdf", new byte[]{1}))
                .andExpect(status().isCreated()).andReturn());
        api.delete(adminToken, "/api/v1/materials/" + second).andExpect(status().isNoContent());
    }

    /** MATERIALS moduli o'chirilsa yuklash va ko'rish 403 FEATURE_DISABLED beradi */
    @Test
    void featureFlagBlocksModule() throws Exception {
        setMaterials(false);
        try {
            upload(teacher1Token, groupId, "Bloklangan", pdf("g.pdf", new byte[]{1}))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.code").value("FEATURE_DISABLED"));
            api.get(memberToken, "/api/v1/groups/" + groupId + "/materials")
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.code").value("FEATURE_DISABLED"));
        } finally {
            setMaterials(true);
        }
    }

    /** PDF fayl yasaydi */
    private MockMultipartFile pdf(String name, byte[] content) {
        return new MockMultipartFile("file", name, "application/pdf", content);
    }

    /** Material yuklash so'rovini yuboradi (fayl yoki sarlavha null bo'lsa, shu qism yuborilmaydi) */
    private ResultActions upload(String token, Long group, String title, MockMultipartFile file) throws Exception {
        var request = multipart("/api/v1/groups/{id}/materials", group);
        request.header("Authorization", "Bearer " + token);
        if (file != null) {
            request.file(file);
        }
        if (title != null) {
            request.param("title", title);
        }
        return mockMvc.perform(request);
    }

    /** SUPER_ADMIN nomidan markazning MATERIALS modulini yoqadi yoki o'chiradi */
    private void setMaterials(boolean enabled) throws Exception {
        api.put(superToken, "/api/v1/centers/" + centerId + "/features",
                Map.of("features", Map.of("MATERIALS", enabled))).andExpect(status().isOk());
    }
}
