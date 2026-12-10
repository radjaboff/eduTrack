package com.edutrack.center.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/** Markazga yangi bayram / dam olish kuni qo'shish so'rovi. */
public record CreateHolidayRequest(
        @NotNull(message = "Bayram sanasi ko'rsatilishi shart")
        LocalDate holidayDate,

        @NotBlank(message = "Bayram nomi bo'sh bo'lmasligi kerak")
        @Size(max = 150, message = "Bayram nomi 150 belgidan oshmasligi kerak")
        String name
) {
}
