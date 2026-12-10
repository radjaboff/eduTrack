package com.edutrack.group.dto;

import com.edutrack.group.domain.GroupStatus;
import com.edutrack.group.domain.ScheduleSlot;
import com.edutrack.group.domain.StudyGroup;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;

/**
 * Guruh haqida javob.
 *
 * @param id             id
 * @param name           nomi
 * @param course         kurs (id va nom)
 * @param teacher        o'qituvchi (id va to'liq ism)
 * @param startDate      boshlanish sanasi
 * @param endDate        tugash sanasi
 * @param maxStudents    sig'im
 * @param enrolledCount  hozir yozilgan faol o'quvchilar soni
 * @param availableSeats bo'sh o'rinlar soni
 * @param status         holati
 * @param schedule       dars jadvali (hafta kuni bo'yicha tartiblangan)
 */
public record GroupResponse(Long id, String name, CourseRef course, TeacherRef teacher,
                            LocalDate startDate, LocalDate endDate, int maxStudents,
                            int lessonsPerModule,
                            long enrolledCount, long availableSeats, GroupStatus status,
                            List<ScheduleSlotDto> schedule) {

    /** Kursning qisqa ma'lumoti. */
    public record CourseRef(Long id, String name) {
    }

    /** O'qituvchining qisqa ma'lumoti. */
    public record TeacherRef(Long id, String fullName) {
    }

    /** Entity va yozilganlar sonidan javob obyektini yaratadi (tranzaksiya ichida chaqirilishi kerak) */
    public static GroupResponse from(StudyGroup group, long enrolledCount) {
        List<ScheduleSlotDto> slots = group.getSchedule().stream()
                .sorted(Comparator.comparing(ScheduleSlot::getDayOfWeek))
                .map(ScheduleSlotDto::from)
                .toList();
        return new GroupResponse(
                group.getId(),
                group.getName(),
                new CourseRef(group.getCourse().getId(), group.getCourse().getName()),
                new TeacherRef(group.getTeacher().getId(),
                        group.getTeacher().getFirstName() + " " + group.getTeacher().getLastName()),
                group.getStartDate(),
                group.getEndDate(),
                group.getMaxStudents(),
                group.getLessonsPerModule(),
                enrolledCount,
                Math.max(0, group.getMaxStudents() - enrolledCount),
                group.getStatus(),
                slots);
    }
}