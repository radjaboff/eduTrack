package com.edutrack.course.domain;

import com.edutrack.common.entity.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/** O'quv markaz kursi (masalan, "Java backend"). */
@Entity
@Table(name = "courses")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Course extends BaseEntity {

    /** Kurs qaysi markazga tegishli */
    @Column(name = "center_id", nullable = false)
    private Long centerId;

    /** Kurs nomi */
    @Column(nullable = false, length = 150)
    private String name;

    /** Tavsif (ixtiyoriy) */
    @Column(length = 2000)
    private String description;

    /** Kurs narxi (pul uchun BigDecimal) */
    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal price;

    /** Davomiyligi (oyda) */
    @Column(name = "duration_months", nullable = false)
    private int durationMonths;

    /** Kurs holati */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CourseStatus status;
}