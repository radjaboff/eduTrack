package com.edutrack.assignment.controller;

import com.edutrack.assignment.dto.SubmissionResponse;
import com.edutrack.assignment.service.SubmissionService;
import com.edutrack.auth.security.AuthPrincipal;
import com.edutrack.center.domain.Feature;
import com.edutrack.center.feature.RequiresFeature;
import com.edutrack.common.response.ApiResponse;
import com.edutrack.common.response.PageResponse;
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
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;

/** Topshirishlar endpointlari. Markazda ASSIGNMENTS moduli o'chiq bo'lsa 403 FEATURE_DISABLED qaytadi. */
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@RequiresFeature(Feature.ASSIGNMENTS)
@Tag(name = "Submissions", description = "Vazifaga javob topshirish")
public class SubmissionController {

    /** Topshirishlar biznes-mantig'i */
    private final SubmissionService submissionService;

    /** O'quvchi javob topshiradi: multipart/form-data, "text" va/yoki "file" maydonlari (201 Created) */
    @PostMapping(value = "/assignments/{assignmentId}/submissions", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Vazifaga javob topshirish (matn va/yoki fayl)")
    public ResponseEntity<ApiResponse<SubmissionResponse>> submit(
            @PathVariable Long assignmentId,
            @RequestParam(required = false) String text,
            @RequestParam(required = false) MultipartFile file,
            @AuthenticationPrincipal AuthPrincipal principal) {
        SubmissionResponse saved = submissionService.submit(assignmentId, principal.getUserId(), text, file);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Javob qabul qilindi", saved));
    }

    /** Vazifaning barcha topshirishlari (ADMIN yoki guruhning o'qituvchisi) */
    @GetMapping("/assignments/{assignmentId}/submissions")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    @Operation(summary = "Vazifa topshirishlari ro'yxati")
    public ApiResponse<PageResponse<SubmissionResponse>> list(
            @PathVariable Long assignmentId,
            @AuthenticationPrincipal AuthPrincipal principal,
            @ParameterObject @PageableDefault(size = 20, sort = "submittedAt", direction = Sort.Direction.DESC)
            Pageable pageable) {
        return ApiResponse.ok(submissionService.listForAssignment(
                assignmentId, principal.getRole(), principal.getUserId(), pageable));
    }

    /** O'quvchining o'z topshirishi */
    @GetMapping("/assignments/{assignmentId}/submissions/me")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Mening topshirishim")
    public ApiResponse<SubmissionResponse> mine(@PathVariable Long assignmentId,
                                                @AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(submissionService.mine(assignmentId, principal.getUserId()));
    }

    /** Topshirilgan faylni yuklab olish (attachment sifatida) */
    @GetMapping("/submissions/{submissionId}/file")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER','STUDENT')")
    @Operation(summary = "Topshirilgan faylni yuklab olish")
    public ResponseEntity<Resource> downloadFile(@PathVariable Long submissionId,
                                                 @AuthenticationPrincipal AuthPrincipal principal) {
        FileDownload download = submissionService.getFile(submissionId, principal.getRole(), principal.getUserId());
        MediaType mediaType = MediaTypeFactory.getMediaType(download.fileName())
                .orElse(MediaType.APPLICATION_OCTET_STREAM);
        return ResponseEntity.ok()
                .contentType(mediaType)
                // attachment: brauzer faylni ochmaydi, yuklab oladi (skript ishga tushishining oldini oladi)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(download.fileName(), StandardCharsets.UTF_8).build().toString())
                .body(download.resource());
    }
}