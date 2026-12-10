package com.edutrack.attendance.controller;

import com.edutrack.attendance.dto.AttendanceMatrixResponse;
import com.edutrack.attendance.dto.LessonAttendanceItem;
import com.edutrack.attendance.dto.MarkAttendanceRequest;
import com.edutrack.attendance.dto.StudentAttendanceResponse;
import com.edutrack.attendance.service.AttendanceService;
import com.edutrack.auth.security.AuthPrincipal;
import com.edutrack.common.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

/** Davomat endpointlari. */
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@Tag(name = "Attendance", description = "Davomat belgilash va ko'rish")
public class AttendanceController {

    /** Davomat biznes-mantig'i */
    private final AttendanceService attendanceService;

    /** Darsga davomat belgilaydi yoki yangilaydi (faqat guruhning o'z o'qituvchisi) */
    @PostMapping("/lessons/{lessonId}/attendance")
    @PreAuthorize("hasRole('TEACHER')")
    @Operation(summary = "Darsga davomat belgilash (ommaviy)")
    public ApiResponse<List<LessonAttendanceItem>> mark(@PathVariable Long lessonId,
                                                        @Valid @RequestBody MarkAttendanceRequest request,
                                                        @AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok("Davomat saqlandi", attendanceService.mark(lessonId, request, principal.getUserId()));
    }

    /** Dars davomati: guruh o'quvchilari va ularning belgilari */
    @GetMapping("/lessons/{lessonId}/attendance")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    @Operation(summary = "Dars davomatini ko'rish")
    public ApiResponse<List<LessonAttendanceItem>> getLessonAttendance(@PathVariable Long lessonId,
                                                                       @AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(attendanceService.getLessonAttendance(lessonId, principal.teacherScopeId()));
    }

    /** Guruhning modul bo'yicha matrix davomat jadvali */
    @GetMapping("/groups/{groupId}/attendance/matrix")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    @Operation(summary = "Guruhning modul bo'yicha matrix davomat jadvali")
    public ApiResponse<AttendanceMatrixResponse> getGroupMatrix(
            @PathVariable Long groupId,
            @RequestParam(required = false) Integer moduleNumber,
            @AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(attendanceService.getGroupMatrix(groupId, moduleNumber, principal.teacherScopeId()));
    }

    /** O'quvchi davomati va foizi: ?groupId=1&from=2027-01-01&to=2027-01-31 */
    @GetMapping("/students/{studentId}/attendance")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER','STUDENT','PARENT')")
    @Operation(summary = "O'quvchi davomati va davomat foizi")
    public ApiResponse<StudentAttendanceResponse> getStudentAttendance(
            @PathVariable Long studentId,
            @RequestParam(required = false) Long groupId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(attendanceService.getStudentAttendance(
                studentId, groupId, from, to, principal.getRole(), principal.getUserId()));
    }
}