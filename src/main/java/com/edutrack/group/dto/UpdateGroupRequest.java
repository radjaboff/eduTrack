package com.edutrack.group.dto;

import com.edutrack.group.domain.GroupStatus;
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
 * Guruhni yangilash so'rovi (kursni o'zgartirib bo'lmaydi).
 *
 * @param teacherId   o'qituvchi id'si
 * @param name        guruh nomi
 * @param startDate   boshlanish sanasi
 * @param endDate     tugash sanasi (ixtiyoriy)
 * @param maxStudents sig'im (hozirgi o'quvchilar sonidan kam bo'lmasligi kerak)
 * @param status      guruh holati
 * @param schedule    yangi dars jadvali (eskisini to'liq almashtiradi)
 */
public record UpdateGroupRequest(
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

        @NotNull(message = "Holat kiritilishi shart")
        GroupStatus status,

        @NotEmpty(message = "Kamida bitta dars vaqti kiritilishi shart")
        @Valid
        List<ScheduleSlotDto> schedule
) {
}