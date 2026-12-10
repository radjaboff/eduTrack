package com.edutrack.group.dto;

import com.edutrack.group.domain.ScheduleSlot;
import jakarta.validation.constraints.NotNull;

import java.time.DayOfWeek;
import java.time.LocalTime;

/**
 * Bitta dars vaqti (so'rovda ham, javobda ham).
 *
 * @param dayOfWeek hafta kuni (MONDAY ... SUNDAY)
 * @param startTime boshlanish vaqti (HH:mm)
 * @param endTime   tugash vaqti (HH:mm)
 */
public record ScheduleSlotDto(
        @NotNull(message = "Hafta kuni kiritilishi shart")
        DayOfWeek dayOfWeek,

        @NotNull(message = "Boshlanish vaqti kiritilishi shart")
        LocalTime startTime,

        @NotNull(message = "Tugash vaqti kiritilishi shart")
        LocalTime endTime
) {

    /** Entity'dan DTO yaratadi */
    public static ScheduleSlotDto from(ScheduleSlot slot) {
        return new ScheduleSlotDto(slot.getDayOfWeek(), slot.getStartTime(), slot.getEndTime());
    }
}