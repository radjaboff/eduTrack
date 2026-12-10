package com.edutrack.lesson.domain;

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

import java.time.LocalDate;

/** Guruhning bitta darsi (aniq sanada). */
@Entity
@Table(name = "lessons")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Lesson extends BaseEntity {

    /** Dars qaysi markazga tegishli */
    @Column(name = "center_id", nullable = false)
    private Long centerId;

    /** Dars qaysi guruhniki */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "group_id", nullable = false)
    private StudyGroup group;

    /** Dars sanasi */
    @Column(name = "lesson_date", nullable = false)
    private LocalDate lessonDate;

    /** Dars mavzusi (ixtiyoriy) */
    @Column(length = 255)
    private String topic;

    /** Modul raqami (1-modul, 2-modul...) */
    @Builder.Default
    @Column(name = "module_number", nullable = false)
    private int moduleNumber = 1;

    /** Moduldagi dars tartib raqami (1..N) */
    @Column(name = "lesson_order")
    private Integer lessonOrder;

    /** Dars holati (rejalashtirilgan, yakunlangan, bekor qilingan) */
    @Builder.Default
    @jakarta.persistence.Enumerated(jakarta.persistence.EnumType.STRING)
    @Column(nullable = false, length = 20)
    private LessonStatus status = LessonStatus.SCHEDULED;
}