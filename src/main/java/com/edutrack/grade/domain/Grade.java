package com.edutrack.grade.domain;

import com.edutrack.assignment.domain.Submission;
import com.edutrack.common.entity.BaseEntity;
import com.edutrack.group.domain.StudyGroup;
import com.edutrack.user.domain.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/** Baho. Ball, maksimum va vazn nusxa sifatida saqlanadi: vazifa keyin o'zgarsa ham baho buzilmaydi. */
@Entity
@Table(name = "grades")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Grade extends BaseEntity {

    /** Baho qaysi markazga tegishli */
    @Column(name = "center_id", nullable = false)
    private Long centerId;

    /** Qaysi guruhda */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "group_id", nullable = false)
    private StudyGroup group;

    /** Qaysi o'quvchiga */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    /** Baho turi */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private GradeKind kind;

    /** Vazifa bahosi bo'lsa, qaysi topshirishniki (imtihonda null) */
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "submission_id", unique = true)
    private Submission submission;

    /** Vazifa yoki imtihon nomi */
    @Column(nullable = false, length = 200)
    private String title;

    /** Olingan ball */
    @Column(nullable = false, precision = 6, scale = 2)
    private BigDecimal score;

    /** Eng yuqori ball */
    @Column(name = "max_score", nullable = false, precision = 6, scale = 2)
    private BigDecimal maxScore;

    /** O'rtacha bahodagi vazni */
    @Column(nullable = false, precision = 4, scale = 2)
    private BigDecimal weight;

    /** Izoh (ixtiyoriy) */
    @Column(length = 1000)
    private String comment;

    /** Bahoni qo'ygan o'qituvchi id'si */
    @Column(name = "graded_by")
    private Long gradedById;
}