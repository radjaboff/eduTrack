package com.edutrack.group.controller;

import com.edutrack.auth.security.AuthPrincipal;
import com.edutrack.common.response.ApiResponse;
import com.edutrack.common.response.PageResponse;
import com.edutrack.group.domain.GroupStatus;
import com.edutrack.group.dto.CreateGroupRequest;
import com.edutrack.group.dto.GroupResponse;
import com.edutrack.group.dto.UpdateGroupRequest;
import com.edutrack.group.service.GroupService;
import com.edutrack.user.domain.Role;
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
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;

/** Guruhlar endpointlari: yozish ADMIN, o'qish ADMIN va TEACHER (o'qituvchi faqat o'z guruhlarini ko'radi). */
@RestController
@RequestMapping("/api/v1/groups")
@RequiredArgsConstructor
@Tag(name = "Groups", description = "Guruhlar va dars jadvali")
public class GroupController {

    /** Guruhlar biznes-mantig'i */
    private final GroupService groupService;

    /** Yangi guruh yaratadi (201 Created) */
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Guruh yaratish")
    public ResponseEntity<ApiResponse<GroupResponse>> create(@Valid @RequestBody CreateGroupRequest request) {
        GroupResponse created = groupService.create(request);
        return ResponseEntity.created(URI.create("/api/v1/groups/" + created.id()))
                .body(ApiResponse.ok("Guruh yaratildi", created));
    }

    /** Ro'yxat: ?courseId=1&teacherId=2&status=ACTIVE&page=0&size=20&sort=name,asc */
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    @Operation(summary = "Guruhlar ro'yxati (filtr, sahifalash)")
    public ApiResponse<PageResponse<GroupResponse>> list(
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long teacherId,
            @RequestParam(required = false) GroupStatus status,
            @AuthenticationPrincipal AuthPrincipal principal,
            @ParameterObject @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC)
            Pageable pageable) {
        return ApiResponse.ok(groupService.list(courseId, teacherId, status, teacherScope(principal), pageable));
    }

    /** Bitta guruh */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    @Operation(summary = "Guruhni id bo'yicha olish")
    public ApiResponse<GroupResponse> getById(@PathVariable Long id, @AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(groupService.getById(id, teacherScope(principal)));
    }

    /** Guruhni yangilaydi */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Guruhni yangilash")
    public ApiResponse<GroupResponse> update(@PathVariable Long id, @Valid @RequestBody UpdateGroupRequest request) {
        return ApiResponse.ok(groupService.update(id, request));
    }

    /** O'qituvchi bo'lsa uning id'sini (faqat o'z guruhlarini ko'rishi uchun), aks holda null qaytaradi */
    private Long teacherScope(AuthPrincipal principal) {
        return principal.getRole() == Role.TEACHER ? principal.getUserId() : null;
    }
}