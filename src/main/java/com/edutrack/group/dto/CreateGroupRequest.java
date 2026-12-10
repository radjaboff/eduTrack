package com.edutrack.group.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

/**
 * Yangi guruh yaratish so'rovi.
 *
 * @param courseId    kurs id'si (faol kurs bo'lishi kerak)
 * @param teacherId   o'qituvchi id'si (faol TEACHER bo'lishi kerak)
 * @param name        guruh nomi
 * @param startDate   boshlanish sanasi
 * @param endDate     tugash sanasi (ixtiyoriy)
 * @param maxStudents sig'im (1-200)
 * @param schedule    dars jadvali (kamida bitta vaqt)
 */
public record CreateGroupRequest(
        @NotNull(message = "Kurs kiritilishi shart")
        Long courseId,

        @NotNull(message = "O'qituvchi kiritilishi shart")
        Long teacherId,

        @NotBlank(message = "Guruh nomi kiritilishi shart")
        @Size(max = 100, message = "Guruh nomi 100 belgidan oshmasligi kerak")
        String name,

        @NotNull(message = "Boshlanish sanasi kiritilishi shart")
        LocalDate startDate,

        LocalDate endDate,

        @NotNull(message = "Sig'im kiritilishi shart")
        @Min(value = 1, message = "Sig'im kamida 1")
        @Max(value = 200, message = "Sig'im ko'pi bilan 200")
        Integer maxStudents,

        @Min(value = 1, message = "Moduldagi darslar soni kamida 1")
        @Max(value = 60, message = "Moduldagi darslar soni ko'pi bilan 60")
        Integer lessonsPerModule,

        @NotEmpty(message = "Kamida bitta dars vaqti kiritilishi shart")
        @Valid
        List<ScheduleSlotDto> schedule
) {
}