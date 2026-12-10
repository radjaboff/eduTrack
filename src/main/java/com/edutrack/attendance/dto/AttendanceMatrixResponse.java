package com.edutrack.attendance.dto;

import com.edutrack.attendance.domain.AttendanceStatus;
import com.edutrack.lesson.domain.LessonStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * Guruhning modul bo'yicha matrix davomat jadvali javobi.
 * Har bir qatorda o'quvchi va har bir ustunda moduldagi darslar (1..N) ko'rsatiladi.
 */
public record AttendanceMatrixResponse(
        Long groupId,
        String groupName,
        String courseName,
        String teacherName,
        int lessonsPerModule,
        List<Integer> availableModules,
        int currentModuleNumber,
        BigDecimal overallAttendancePercent,
        List<MatrixLessonDto> lessons,
        List<MatrixStudentRowDto> students
) {

    /** Matrix ustunidagi bitta dars haqida ma'lumot. */
    public record MatrixLessonDto(
            Long id,
            int moduleNumber,
            Integer lessonOrder,
            LocalDate lessonDate,
            String topic,
            LessonStatus status,
            String startTime,
            String endTime
    ) {
    }

    /** Matrix katakchasidagi bitta o'quvchi-dars davomat belgisi. */
    public record MatrixCellDto(
            AttendanceStatus status,
            String note
    ) {
    }

    /** Matrix qatoridagi bitta o'quvchi va uning darslar bo'yicha belgilari. */
    public record MatrixStudentRowDto(
            Long studentId,
            String fullName,
            String phone,
            BigDecimal attendancePercent,
            long presentCount,
            long lateCount,
            long absentCount,
            Map<Long, MatrixCellDto> records
    ) {
    }
}
