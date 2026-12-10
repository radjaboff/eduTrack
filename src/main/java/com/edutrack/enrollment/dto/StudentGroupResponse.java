package com.edutrack.enrollment.dto;

import com.edutrack.group.domain.GroupStatus;
import com.edutrack.group.dto.ScheduleSlotDto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/**
 * O'quvchining bitta guruhi (kabinetda "Guruhlarim" uchun).
 *
 * @param enrollmentId yozilish id'si
 * @param enrolledAt   yozilgan vaqt
 * @param group        guruh ma'lumoti
 */
public record StudentGroupResponse(Long enrollmentId, Instant enrolledAt, GroupInfo group) {

    /** O'qituvchining qisqa ma'lumoti. */
    public record TeacherRef(Long id, String fullName) {
    }

    /** Guruhning to'liq ma'lumoti. */
    public record GroupInfo(Long id, String name, String courseName, TeacherRef teacher,
                            List<ScheduleSlotDto> schedule, LocalDate startDate, LocalDate endDate,
                            GroupStatus status) {
    }
}