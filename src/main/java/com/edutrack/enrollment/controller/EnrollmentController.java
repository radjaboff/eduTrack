package com.edutrack.enrollment.controller;

import com.edutrack.auth.security.AuthPrincipal;
import com.edutrack.common.response.ApiResponse;
import com.edutrack.enrollment.dto.EnrollmentRequest;
import com.edutrack.enrollment.dto.EnrollmentResponse;
import com.edutrack.enrollment.dto.TransferRequest;
import com.edutrack.enrollment.service.EnrollmentService;
import com.edutrack.user.domain.Role;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Yozilish endpointlari: yozish/chiqarish/ko'chirish ADMIN, guruh o'quvchilari ro'yxati ADMIN va TEACHER. */
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@Tag(name = "Enrollments", description = "O'quvchini guruhga yozish, chiqarish, ko'chirish")
public class EnrollmentController {

    /** Yozilishlar biznes-mantig'i */
    private final EnrollmentService enrollmentService;

    /** O'quvchini guruhga yozadi (201 Created); guruh to'lgan bo'lsa 409 */
    @PostMapping("/enrollments")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "O'quvchini guruhga yozish")
    public ResponseEntity<ApiResponse<EnrollmentResponse>> enroll(@Valid @RequestBody EnrollmentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("O'quvchi guruhga yozildi", enrollmentService.enroll(request)));
    }

    /** O'quvchini guruhdan chiqaradi (204 No Content) */
    @DeleteMapping("/enrollments/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "O'quvchini guruhdan chiqarish")
    public ResponseEntity<Void> leave(@PathVariable Long id) {
        enrollmentService.leave(id);
        return ResponseEntity.noContent().build();
    }

    /** O'quvchini boshqa guruhga ko'chiradi */
    @PatchMapping("/enrollments/{id}/transfer")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "O'quvchini boshqa guruhga ko'chirish")
    public ApiResponse<EnrollmentResponse> transfer(@PathVariable Long id,
                                                    @Valid @RequestBody TransferRequest request) {
        return ApiResponse.ok("O'quvchi ko'chirildi", enrollmentService.transfer(id, request.targetGroupId()));
    }

    /** Guruhdagi faol o'quvchilar; o'qituvchi faqat o'z guruhini ko'radi */
    @GetMapping("/groups/{groupId}/students")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    @Operation(summary = "Guruh o'quvchilari ro'yxati")
    public ApiResponse<List<EnrollmentResponse>> listGroupStudents(@PathVariable Long groupId,
                                                                   @AuthenticationPrincipal AuthPrincipal principal) {
        Long teacherScope = principal.getRole() == Role.TEACHER ? principal.getUserId() : null;
        return ApiResponse.ok(enrollmentService.listGroupStudents(groupId, teacherScope));
    }
}