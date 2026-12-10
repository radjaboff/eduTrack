package com.edutrack.course.controller;

import com.edutrack.common.response.ApiResponse;
import com.edutrack.common.response.PageResponse;
import com.edutrack.course.domain.CourseStatus;
import com.edutrack.course.dto.CourseRequest;
import com.edutrack.course.dto.CourseResponse;
import com.edutrack.course.service.CourseService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;

/** Kurslar endpointlari: yozish faqat ADMIN, o'qish markazning barcha rollari uchun. */
@RestController
@RequestMapping("/api/v1/courses")
@RequiredArgsConstructor
@Tag(name = "Courses", description = "Kurslar")
public class CourseController {

    /** Kurslar biznes-mantig'i */
    private final CourseService courseService;

    /** Yangi kurs yaratadi (201 Created) */
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Kurs yaratish")
    public ResponseEntity<ApiResponse<CourseResponse>> create(@Valid @RequestBody CourseRequest request) {
        CourseResponse created = courseService.create(request);
        return ResponseEntity.created(URI.create("/api/v1/courses/" + created.id()))
                .body(ApiResponse.ok("Kurs yaratildi", created));
    }

    /** Ro'yxat: ?search=java&status=ACTIVE&page=0&size=20&sort=name,asc (standart: faqat ACTIVE) */
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER','STUDENT','PARENT')")
    @Operation(summary = "Kurslar ro'yxati (qidiruv, filtr, sahifalash)")
    public ApiResponse<PageResponse<CourseResponse>> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) CourseStatus status,
            @ParameterObject @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC)
            Pageable pageable) {
        return ApiResponse.ok(courseService.list(search, status, pageable));
    }

    /** Bitta kurs */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER','STUDENT','PARENT')")
    @Operation(summary = "Kursni id bo'yicha olish")
    public ApiResponse<CourseResponse> getById(@PathVariable Long id) {
        return ApiResponse.ok(courseService.getById(id));
    }

    /** Kursni yangilaydi */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Kursni yangilash")
    public ApiResponse<CourseResponse> update(@PathVariable Long id, @Valid @RequestBody CourseRequest request) {
        return ApiResponse.ok(courseService.update(id, request));
    }

    /** Kursni arxivlaydi (204 No Content) */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Kursni arxivlash")
    public ResponseEntity<Void> archive(@PathVariable Long id) {
        courseService.archive(id);
        return ResponseEntity.noContent().build();
    }
}