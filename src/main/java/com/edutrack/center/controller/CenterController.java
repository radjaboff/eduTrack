package com.edutrack.center.controller;

import com.edutrack.center.domain.CenterStatus;
import com.edutrack.center.dto.CenterResponse;
import com.edutrack.center.dto.CreateCenterRequest;
import com.edutrack.center.dto.FeatureStateResponse;
import com.edutrack.center.dto.UpdateCenterRequest;
import com.edutrack.center.dto.UpdateCenterStatusRequest;
import com.edutrack.center.dto.UpdateFeaturesRequest;
import com.edutrack.center.service.CenterService;
import com.edutrack.common.response.ApiResponse;
import com.edutrack.common.response.PageResponse;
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
import java.util.List;

/** Markazlarni boshqarish endpointlari: faqat SUPER_ADMIN. */
@RestController
@RequestMapping("/api/v1/centers")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')") // Butun controller faqat SUPER_ADMIN uchun
@Tag(name = "Centers (SUPER_ADMIN)", description = "Markazlarni yaratish va boshqarish")
public class CenterController {

    /** Markazlar biznes-mantig'i */
    private final CenterService centerService;

    /** Yangi markaz va uning birinchi adminini yaratadi (201 Created) */
    @PostMapping
    @Operation(summary = "Markaz yaratish (admin bilan birga)")
    public ResponseEntity<ApiResponse<CenterResponse>> create(@Valid @RequestBody CreateCenterRequest request) {
        CenterResponse created = centerService.create(request);
        return ResponseEntity.created(URI.create("/api/v1/centers/" + created.id()))
                .body(ApiResponse.ok("Markaz yaratildi", created));
    }

    /** Markazlar ro'yxati: ?search=nom&status=ACTIVE&page=0&size=20&sort=createdAt,desc */
    @GetMapping
    @Operation(summary = "Markazlar ro'yxati (qidiruv, filtr, sahifalash)")
    public ApiResponse<PageResponse<CenterResponse>> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) CenterStatus status,
            @ParameterObject @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC)
            Pageable pageable) {
        return ApiResponse.ok(centerService.list(search, status, pageable));
    }

    /** Bitta markaz ma'lumoti */
    @GetMapping("/{id}")
    @Operation(summary = "Markazni id bo'yicha olish")
    public ApiResponse<CenterResponse> getById(@PathVariable Long id) {
        return ApiResponse.ok(centerService.getById(id));
    }

    /** Markaz ma'lumotlarini yangilash */
    @PutMapping("/{id}")
    @Operation(summary = "Markaz ma'lumotlarini yangilash")
    public ApiResponse<CenterResponse> update(@PathVariable Long id,
                                              @Valid @RequestBody UpdateCenterRequest request) {
        return ApiResponse.ok(centerService.update(id, request));
    }

    /** Markazni faollashtirish yoki to'xtatish */
    @PatchMapping("/{id}/status")
    @Operation(summary = "Markaz holatini o'zgartirish (ACTIVE / SUSPENDED)")
    public ApiResponse<CenterResponse> updateStatus(@PathVariable Long id,
                                                    @Valid @RequestBody UpdateCenterStatusRequest request) {
        return ApiResponse.ok(centerService.updateStatus(id, request.status()));
    }

    /** Markaz modullarining holati */
    @GetMapping("/{id}/features")
    @Operation(summary = "Markaz modullari holati")
    public ApiResponse<List<FeatureStateResponse>> getFeatures(@PathVariable Long id) {
        return ApiResponse.ok(centerService.getFeatures(id));
    }

    /** Markaz modullarini yoqish/o'chirish */
    @PutMapping("/{id}/features")
    @Operation(summary = "Markaz modullarini yoqish/o'chirish")
    public ApiResponse<List<FeatureStateResponse>> updateFeatures(@PathVariable Long id,
                                                                  @Valid @RequestBody UpdateFeaturesRequest request) {
        return ApiResponse.ok(centerService.updateFeatures(id, request));
    }
}