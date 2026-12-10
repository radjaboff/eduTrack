package com.edutrack.assignment.domain;

import com.edutrack.common.entity.BaseEntity;
import com.edutrack.group.domain.StudyGroup;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

/** O'qituvchi guruhga bergan vazifa. */
@Entity
@Table(name = "assignments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Assignment extends BaseEntity {

    /** Vazifa qaysi markazga tegishli */
    @Column(name = "center_id", nullable = false)
    private Long centerId;

    /** Vazifa berilgan guruh */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "group_id", nullable = false)
    private StudyGroup group;

    /** Sarlavha */
    @Column(nullable = false, length = 200)
    private String title;

    /** Tavsif (ixtiyoriy) */
    @Column(length = 4000)
    private String description;

    /** Topshirish muddati */
    @Column(nullable = false)
    private Instant deadline;

    /** Eng yuqori ball */
    @Column(name = "max_score", nullable = false, precision = 6, scale = 2)
    private BigDecimal maxScore;

    /** O'rtacha bahodagi vazni */
    @Column(nullable = false, precision = 4, scale = 2)
    private BigDecimal weight;

    /** Vazifani bergan o'qituvchi id'si */
}
