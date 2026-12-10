package com.edutrack.user.controller;

import com.edutrack.auth.security.AuthPrincipal;
import com.edutrack.common.response.ApiResponse;
import com.edutrack.common.response.PageResponse;
import com.edutrack.user.domain.Role;
import com.edutrack.user.domain.UserStatus;
import com.edutrack.user.dto.CreateUserRequest;
import com.edutrack.user.dto.ResetPasswordRequest;
import com.edutrack.user.dto.UpdateUserRequest;
import com.edutrack.user.dto.UpdateUserStatusRequest;
import com.edutrack.user.dto.UserResponse;
import com.edutrack.user.service.UserService;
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
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;

/** Markaz foydalanuvchilarini boshqarish endpointlari (faqat markaz ADMIN'i). */
@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Users", description = "Markaz foydalanuvchilari: o'qituvchi, o'quvchi, ota-ona")
public class UserController {

    /** Foydalanuvchilar biznes-mantig'i */
    private final UserService userService;

    /** Yangi foydalanuvchi yaratadi (201 Created) */
    @PostMapping
    @Operation(summary = "Foydalanuvchi yaratish (TEACHER, STUDENT, PARENT)")
    public ResponseEntity<ApiResponse<UserResponse>> create(@Valid @RequestBody CreateUserRequest request) {
        UserResponse created = userService.create(request);
        return ResponseEntity.created(URI.create("/api/v1/users/" + created.id()))
                .body(ApiResponse.ok("Foydalanuvchi yaratildi", created));
    }

    /** Ro'yxat: ?search=ali&role=STUDENT&status=ACTIVE&page=0&size=20&sort=lastName,asc */
    @GetMapping
    @Operation(summary = "Foydalanuvchilar ro'yxati (qidiruv, filtr, sahifalash)")
    public ApiResponse<PageResponse<UserResponse>> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Role role,
            @RequestParam(required = false) UserStatus status,
            @ParameterObject @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC)
            Pageable pageable) {
        return ApiResponse.ok(userService.list(search, role, status, pageable));
    }

    /** Bitta foydalanuvchi */
    @GetMapping("/{id}")
    @Operation(summary = "Foydalanuvchini id bo'yicha olish")
    public ApiResponse<UserResponse> getById(@PathVariable Long id) {
        return ApiResponse.ok(userService.getById(id));
    }

    /** Ma'lumotlarni yangilash */
    @PutMapping("/{id}")
    @Operation(summary = "Foydalanuvchi ma'lumotlarini yangilash")
    public ApiResponse<UserResponse> update(@PathVariable Long id, @Valid @RequestBody UpdateUserRequest request) {
        return ApiResponse.ok(userService.update(id, request));
    }

    /** Bloklash yoki faollashtirish */
    @PatchMapping("/{id}/status")
    @Operation(summary = "Foydalanuvchi holatini o'zgartirish (ACTIVE / BLOCKED)")
    public ApiResponse<UserResponse> updateStatus(@PathVariable Long id,
                                                  @Valid @RequestBody UpdateUserStatusRequest request,
                                                  @AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(userService.updateStatus(id, request.status(), principal.getUserId()));
    }

    /** Parolni tiklash (admin yangi parol belgilaydi) */
    @PutMapping("/{id}/password")
    @Operation(summary = "Foydalanuvchi parolini tiklash")
    public ApiResponse<Void> resetPassword(@PathVariable Long id, @Valid @RequestBody ResetPasswordRequest request) {
        userService.resetPassword(id, request);
        return ApiResponse.message("Parol yangilandi");
    }

    /** Foydalanuvchini o'chirish (soft delete), 204 No Content */
    @DeleteMapping("/{id}")
    @Operation(summary = "Foydalanuvchini o'chirish")
    public ResponseEntity<Void> delete(@PathVariable Long id, @AuthenticationPrincipal AuthPrincipal principal) {
        userService.delete(id, principal.getUserId());
        return ResponseEntity.noContent().build();
    }
}