package com.edutrack.auth.controller;

import com.edutrack.auth.dto.*;
import com.edutrack.auth.security.AuthPrincipal;
import com.edutrack.auth.service.AuthService;
import com.edutrack.common.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import jakarta.servlet.http.HttpServletRequest;

/** Autentifikatsiya endpointlari: login, refresh, logout, me. */
@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
@Tag(name = "Auth", description = "Login, tokenni yangilash va joriy foydalanuvchi")
public class AuthController {

    /** Autentifikatsiya biznes-mantig'i */
    private final AuthService authService;

    /** Telefon va parol bilan kirish */
    @PostMapping("/login")
    @SecurityRequirements // Swagger'da bu endpoint token talab qilmasligini bildiradi
    @Operation(summary = "Tizimga kirish (login)")
    public ApiResponse<TokenResponse> login(@Valid @RequestBody LoginRequest request,
                                            HttpServletRequest httpRequest) {
        return ApiResponse.ok(authService.login(request, httpRequest.getRemoteAddr()));
    }

    /** Refresh token bilan yangi token juftligini olish */
    @PostMapping("/refresh")
    @SecurityRequirements
    @Operation(summary = "Tokenni yangilash")
    public ApiResponse<TokenResponse> refresh(@Valid @RequestBody RefreshRequest request) {
        return ApiResponse.ok(authService.refresh(request));
    }

    /** Refresh tokenni bekor qilib chiqish */
    @PostMapping("/logout")
    @Operation(summary = "Tizimdan chiqish (logout)")
    public ApiResponse<Void> logout(@Valid @RequestBody RefreshRequest request) {
        authService.logout(request);
        return ApiResponse.message("Tizimdan chiqildi");
    }

    /** Joriy foydalanuvchi ma'lumoti */
    @GetMapping("/me")
    @Operation(summary = "Joriy foydalanuvchi")
    public ApiResponse<UserInfoResponse> me(@AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(authService.me(principal.getUserId()));
    }


    /** Parolni o'zgartiradi; muvaffaqiyatdan keyin barcha sessiyalar bekor qilinadi */
    @PutMapping("/password")
    @Operation(summary = "Parolni o'zgartirish")
    public ApiResponse<Void> changePassword(@Valid @RequestBody ChangePasswordRequest request,
                                            @AuthenticationPrincipal AuthPrincipal principal) {
        authService.changePassword(principal.getUserId(), request);
        return ApiResponse.message("Parol o'zgartirildi, qaytadan kiring");
    }
}
