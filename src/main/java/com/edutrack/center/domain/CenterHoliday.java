package com.edutrack.center.domain;

import com.edutrack.common.entity.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

/** Markazning bayram yoki dam olish kuni; modul darslari avtomatik yaratilganda tashlab o'tiladi. */
@Entity
@Table(name = "center_holidays")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CenterHoliday extends BaseEntity {

    /** Bayram qaysi markazga tegishli */
    @Column(name = "center_id", nullable = false)
    private Long centerId;

    /** Bayram sanasi */
    @Column(name = "holiday_date", nullable = false)
    private LocalDate holidayDate;

    /** Bayram nomi (masalan, Navro'z, Mustaqillik kuni) */
    @Column(nullable = false, length = 150)
    private String name;
}
