package com.edutrack.material.controller;

import com.edutrack.auth.security.AuthPrincipal;
import com.edutrack.center.domain.Feature;
import com.edutrack.center.feature.RequiresFeature;
import com.edutrack.common.response.ApiResponse;
import com.edutrack.common.response.PageResponse;
import com.edutrack.material.dto.MaterialResponse;
import com.edutrack.material.service.MaterialService;
import com.edutrack.storage.FileDownload;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;

/** Dars materiallari endpointlari. Markazda MATERIALS moduli o'chiq bo'lsa 403 FEATURE_DISABLED qaytadi. */
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@RequiresFeature(Feature.MATERIALS)
@Tag(name = "Materials", description = "Dars materiallari")
public class MaterialController {

    /** Materiallar biznes-mantig'i */
    private final MaterialService materialService;

    /** Material yuklaydi: multipart/form-data (title, description, file), 201 Created */
    @PostMapping(value = "/groups/{groupId}/materials", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('TEACHER')")
    @Operation(summary = "Material yuklash")
    public ResponseEntity<ApiResponse<MaterialResponse>> upload(@PathVariable Long groupId,
                                                                @RequestParam String title,
                                                                @RequestParam(required = false) String description,
                                                                @RequestParam MultipartFile file,
                                                                @AuthenticationPrincipal AuthPrincipal principal) {
        MaterialResponse created = materialService.upload(groupId, title, description, file, principal.getUserId());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Material yuklandi", created));
    }

    /** Guruh materiallari: ?page=0&size=20&sort=createdAt,desc */
    @GetMapping("/groups/{groupId}/materials")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER','STUDENT')")
    @Operation(summary = "Guruh materiallari ro'yxati")
    public ApiResponse<PageResponse<MaterialResponse>> list(
            @PathVariable Long groupId,
            @AuthenticationPrincipal AuthPrincipal principal,
            @ParameterObject @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC)
            Pageable pageable) {
        return ApiResponse.ok(materialService.list(groupId, principal.getRole(), principal.getUserId(), pageable));
    }

    /** Material faylini yuklab olish (attachment sifatida) */
    @GetMapping("/materials/{id}/download")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER','STUDENT')")
    @Operation(summary = "Materialni yuklab olish")
    public ResponseEntity<Resource> download(@PathVariable Long id, @AuthenticationPrincipal AuthPrincipal principal) {
        FileDownload download = materialService.download(id, principal.getRole(), principal.getUserId());
        MediaType mediaType = MediaTypeFactory.getMediaType(download.fileName())
                .orElse(MediaType.APPLICATION_OCTET_STREAM);
        return ResponseEntity.ok()
                .contentType(mediaType)
                // attachment: brauzer faylni ochmaydi, yuklab oladi (skript ishga tushishining oldini oladi)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(download.fileName(), StandardCharsets.UTF_8).build().toString())
                .body(download.resource());
    }

    /** Materialni o'chiradi (204 No Content) */
    @DeleteMapping("/materials/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    @Operation(summary = "Materialni o'chirish")
    public ResponseEntity<Void> delete(@PathVariable Long id, @AuthenticationPrincipal AuthPrincipal principal) {
        materialService.delete(id, principal.getRole(), principal.getUserId());
        return ResponseEntity.noContent().build();
    }
}