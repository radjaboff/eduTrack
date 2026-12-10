package com.edutrack.user.controller;

import com.edutrack.common.response.ApiResponse;
import com.edutrack.user.dto.UserResponse;
import com.edutrack.user.service.ParentStudentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** O'quvchi va ota-onani bog'lash endpointlari (faqat markaz ADMIN'i). */
@RestController
@RequestMapping("/api/v1/students/{studentId}/parents")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Parent links", description = "O'quvchi va ota-ona bog'lanishi")
public class ParentLinkController {

    /** Bog'lanish biznes-mantig'i */
    private final ParentStudentService parentStudentService;

    /** Ota-onani o'quvchiga bog'laydi (201 Created) */
    @PostMapping("/{parentId}")
    @Operation(summary = "Ota-onani o'quvchiga bog'lash")
    public ResponseEntity<ApiResponse<Void>> link(@PathVariable Long studentId, @PathVariable Long parentId) {
        parentStudentService.link(studentId, parentId);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.message("Bog'landi"));
    }

    /** O'quvchining ota-onalari */
    @GetMapping
    @Operation(summary = "O'quvchining ota-onalari ro'yxati")
    public ApiResponse<List<UserResponse>> list(@PathVariable Long studentId) {
        return ApiResponse.ok(parentStudentService.listParents(studentId));
    }

    /** Bog'lanishni olib tashlaydi (204 No Content) */
    @DeleteMapping("/{parentId}")
    @Operation(summary = "Bog'lanishni olib tashlash")
    public ResponseEntity<Void> unlink(@PathVariable Long studentId, @PathVariable Long parentId) {
        parentStudentService.unlink(studentId, parentId);
        return ResponseEntity.noContent().build();
    }
}