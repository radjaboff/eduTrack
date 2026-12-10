package com.edutrack.group.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.DayOfWeek;
import java.time.LocalTime;

/** Guruhning bitta dars vaqti (masalan, dushanba 09:00-10:30). Alohida jadval emas, guruhga "ichki" bo'lak. */
@Embeddable
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ScheduleSlot {

    /** Hafta kuni */
    @Enumerated(EnumType.STRING)
    @Column(name = "day_of_week", nullable = false, length = 10)
    private DayOfWeek dayOfWeek;

    /** Dars boshlanish vaqti */
    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    /** Dars tugash vaqti */
    @Column(name = "end_time", nullable = false)
    private LocalTime endTime;
}