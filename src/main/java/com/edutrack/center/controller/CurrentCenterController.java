package com.edutrack.center.controller;

import com.edutrack.auth.security.AuthPrincipal;
import com.edutrack.center.dto.CenterSettingsRequest;
import com.edutrack.center.dto.CenterSettingsResponse;
import com.edutrack.center.dto.CreateHolidayRequest;
import com.edutrack.center.dto.FeatureStateResponse;
import com.edutrack.center.dto.HolidayResponse;
import com.edutrack.center.service.CenterFeatureService;
import com.edutrack.center.service.CenterHolidayService;
import com.edutrack.center.service.CenterSettingsService;
import com.edutrack.common.response.ApiResponse;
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
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.edutrack.center.dto.CenterResponse;
import com.edutrack.center.service.CenterService;
import java.util.List;

/** Foydalanuvchi o'z markazining sozlamalari va modullari bilan ishlaydi (markaz id'si tokendan olinadi). */
@RestController
@RequestMapping("/api/v1/centers/current")
@RequiredArgsConstructor
@Tag(name = "Current center", description = "Joriy foydalanuvchining markazi: sozlamalar va modullar")
public class CurrentCenterController {

    /** Markaz sozlamalari servisi */
    private final CenterSettingsService settingsService;

    /** Markaz modullari servisi */
    private final CenterFeatureService featureService;

    /** Markaz bayram kunlari servisi */
    private final CenterHolidayService holidayService;

    /** Markazlar servisi (joriy markaz ma'lumoti uchun) */
    private final CenterService centerService;

    /** Markaz sozlamalarini ko'rish (ADMIN) */
    @GetMapping("/settings")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Markaz sozlamalari")
    public ApiResponse<CenterSettingsResponse> getSettings(@AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(settingsService.get(principal.getCenterId()));
    }

    /** Markaz sozlamalarini yangilash (ADMIN) */
    @PutMapping("/settings")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Markaz sozlamalarini yangilash")
    public ApiResponse<CenterSettingsResponse> updateSettings(@AuthenticationPrincipal AuthPrincipal principal,
                                                              @Valid @RequestBody CenterSettingsRequest request) {
        return ApiResponse.ok(settingsService.update(principal.getCenterId(), request));
    }

    /** Markazda qaysi modullar yoqilganini ko'rish (frontend menyuni shunga qarab chizadi) */
    @GetMapping("/features")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER','STUDENT','PARENT')")
    @Operation(summary = "Markaz modullari holati")
    public ApiResponse<List<FeatureStateResponse>> getFeatures(@AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(featureService.getFeatureStates(principal.getCenterId()));
    }

    /** Joriy foydalanuvchi markazining ma'lumoti (topbar'da markaz nomi uchun) */
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER','STUDENT','PARENT')")
    @Operation(summary = "Joriy markaz")
    public ApiResponse<CenterResponse> getCurrent(@AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(centerService.getById(principal.getCenterId()));
    }

    /** Markaz bayram va dam olish kunlari ro'yxati */
    @GetMapping("/holidays")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    @Operation(summary = "Markaz bayram kunlari ro'yxati")
    public ApiResponse<List<HolidayResponse>> getHolidays(@AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(holidayService.list(principal.getCenterId()));
    }

    /** Markazga yangi bayram / dam olish kuni qo'shish (ADMIN) */
    @PostMapping("/holidays")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Bayram kuni qo'shish")
    public ResponseEntity<ApiResponse<HolidayResponse>> addHoliday(
            @AuthenticationPrincipal AuthPrincipal principal,
            @Valid @RequestBody CreateHolidayRequest request) {
        HolidayResponse created = holidayService.create(principal.getCenterId(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Bayram kuni qo'shildi", created));
    }

    /** Markaz bayram kunini o'chirish (ADMIN) */
    @DeleteMapping("/holidays/{holidayId}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Bayram kunini o'chirish")
    public ApiResponse<Void> deleteHoliday(@AuthenticationPrincipal AuthPrincipal principal,
                                           @PathVariable Long holidayId) {
        holidayService.delete(principal.getCenterId(), holidayId);
        return ApiResponse.ok("Bayram kuni o'chirildi", null);
    }
}