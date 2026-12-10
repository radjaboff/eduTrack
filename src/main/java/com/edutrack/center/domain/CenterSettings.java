package com.edutrack.center.domain;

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

/** Markazning sozlamalari (to'lov turi, oylik modeli, dars davomiyligi va hokazo). */
@Entity
@Table(name = "center_settings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CenterSettings extends BaseEntity {

    /** Sozlama qaysi markazga tegishli */
    @Column(name = "center_id", nullable = false, unique = true)
    private Long centerId;

    /** To'lov turi */
    @Enumerated(EnumType.STRING)
    @Column(name = "payment_model", nullable = false, length = 20)
    private PaymentModel paymentModel;

    /** O'qituvchi oyligi modeli */
    @Enumerated(EnumType.STRING)
    @Column(name = "teacher_salary_model", nullable = false, length = 20)
    private TeacherSalaryModel teacherSalaryModel;

    /** Bitta dars davomiyligi (daqiqada) */
    @Column(name = "lesson_duration_minutes", nullable = false)
    private int lessonDurationMinutes;

    /** Valyuta kodi (masalan UZS) */
    @Column(nullable = false, length = 3)
    private String currency;

    /** Davomat foizida "kech qoldi" vazni (0.00 - 1.00) */
    @Column(name = "late_weight", nullable = false, precision = 3, scale = 2)
    private BigDecimal lateWeight;
}