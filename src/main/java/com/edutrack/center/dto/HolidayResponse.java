package com.edutrack.center.dto;

import com.edutrack.center.domain.CenterHoliday;

import java.time.Instant;
import java.time.LocalDate;

/** Markaz bayram kuni javobi. */
public record HolidayResponse(Long id, LocalDate holidayDate, String name, Instant createdAt) {

    /** Entity'dan DTO yaratadi */
    public static HolidayResponse from(CenterHoliday holiday) {
        return new HolidayResponse(
                holiday.getId(),
                holiday.getHolidayDate(),
                holiday.getName(),
                holiday.getCreatedAt()
        );
    }
}
