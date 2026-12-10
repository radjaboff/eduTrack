package com.edutrack.lesson.controller;

import com.edutrack.auth.security.AuthPrincipal;
import com.edutrack.common.response.ApiResponse;
import com.edutrack.common.response.PageResponse;
import com.edutrack.lesson.dto.CreateLessonRequest;
import com.edutrack.lesson.dto.GenerateLessonsRequest;
import com.edutrack.lesson.dto.GenerateModuleRequest;
import com.edutrack.lesson.dto.LessonResponse;
import com.edutrack.lesson.dto.RescheduleLessonRequest;
import com.edutrack.lesson.dto.UpdateLessonRequest;
import com.edutrack.lesson.service.LessonService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

/** Darslar endpointlari: ADMIN va TEACHER (o'qituvchi faqat o'z guruhlari bilan ishlaydi). */
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@Tag(name = "Lessons", description = "Guruh darslari va modullar")
public class LessonController {

    /** Darslar biznes-mantig'i */
    private final LessonService lessonService;

    /** Guruhga dars qo'shadi (201 Created) */
    @PostMapping("/groups/{groupId}/lessons")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    @Operation(summary = "Dars yaratish")
    public ResponseEntity<ApiResponse<LessonResponse>> create(@PathVariable Long groupId,
                                                              @Valid @RequestBody CreateLessonRequest request,
                                                              @AuthenticationPrincipal AuthPrincipal principal) {
        LessonResponse created = lessonService.create(groupId, request, principal.teacherScopeId());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Dars yaratildi", created));
    }

    /** Ro'yxat: ?from=2027-01-01&to=2027-01-31&page=0&size=20&sort=lessonDate,desc */
    @GetMapping("/groups/{groupId}/lessons")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    @Operation(summary = "Guruh darslari ro'yxati (sana oralig'i, sahifalash)")
    public ApiResponse<PageResponse<LessonResponse>> list(
            @PathVariable Long groupId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @AuthenticationPrincipal AuthPrincipal principal,
            @ParameterObject @PageableDefault(size = 20, sort = "lessonDate", direction = Sort.Direction.DESC)
            Pageable pageable) {
        return ApiResponse.ok(lessonService.list(groupId, from, to, principal.teacherScopeId(), pageable));
    }

    /** Jadval asosida darslarni avtomatik yaratadi (faqat ADMIN) */
    @PostMapping("/groups/{groupId}/lessons/generate")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Jadval asosida darslarni avtomatik yaratish")
    public ResponseEntity<ApiResponse<List<LessonResponse>>> generate(
            @PathVariable Long groupId, @Valid @RequestBody GenerateLessonsRequest request) {
        List<LessonResponse> created = lessonService.generate(groupId, request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(created.size() + " ta dars yaratildi", created));
    }

    /** Modul asosida N ta darsni (bayram va yakshanbalarni tashlab) yaratadi (faqat ADMIN) */
    @PostMapping("/groups/{groupId}/modules/generate")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Yangi modul darslarini yaratish (bayramlarni avtomatik tashlab)")
    public ResponseEntity<ApiResponse<List<LessonResponse>>> generateModule(
            @PathVariable Long groupId, @Valid @RequestBody(required = false) GenerateModuleRequest request) {
        List<LessonResponse> created = lessonService.generateModule(groupId, request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(created.size() + " ta darsdan iborat modul yaratildi", created));
    }

    /** Darsni ko'chirish, surish (SHIFT) yoki bekor qilish (faqat ADMIN) */
    @PostMapping("/lessons/{lessonId}/reschedule")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Darsni ko'chirish, keyingi darslarni surish yoki bekor qilish")
    public ApiResponse<List<LessonResponse>> reschedule(@PathVariable Long lessonId,
                                                        @Valid @RequestBody RescheduleLessonRequest request) {
        return ApiResponse.ok("Dars jadvali yangilandi", lessonService.reschedule(lessonId, request));
    }

    /** Darsni yakunlash */
    @PatchMapping("/lessons/{lessonId}/complete")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    @Operation(summary = "Darsni yakunlangan deb belgilash")
    public ApiResponse<LessonResponse> complete(@PathVariable Long lessonId,
                                                @AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok("Dars yakunlandi", lessonService.complete(lessonId, principal.teacherScopeId()));
    }

    /** Dars mavzusini yangilash */
    @PatchMapping("/lessons/{lessonId}")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    @Operation(summary = "Dars mavzusini yangilash")
    public ApiResponse<LessonResponse> updateTopic(@PathVariable Long lessonId,
                                                   @Valid @RequestBody UpdateLessonRequest request,
                                                   @AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok("Dars mavzusi yangilandi",
                lessonService.updateTopic(lessonId, request, principal.teacherScopeId()));
    }
}