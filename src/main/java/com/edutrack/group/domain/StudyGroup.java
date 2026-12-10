package com.edutrack.group.domain;

import com.edutrack.common.entity.BaseEntity;
import com.edutrack.course.domain.Course;
import com.edutrack.user.domain.User;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.BatchSize;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/** O'quv guruhi: kurs, o'qituvchi, jadval va sig'im. (JPQL'da GROUP kalit so'z bo'lgani uchun StudyGroup deb nomlandi.) */
@Entity
@Table(name = "study_groups")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StudyGroup extends BaseEntity {

    /** Guruh qaysi markazga tegishli */
    @Column(name = "center_id", nullable = false)
    private Long centerId;

    /** Guruh o'qiydigan kurs */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    /** Guruh o'qituvchisi */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "teacher_id", nullable = false)
    private User teacher;

    /** Guruh nomi */
    @Column(nullable = false, length = 100)
    private String name;

    /** Boshlanish sanasi */
    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    /** Tugash sanasi (ixtiyoriy) */
    @Column(name = "end_date")
    private LocalDate endDate;

    /** Maksimal o'quvchilar soni (sig'im) */
    @Column(name = "max_students", nullable = false)
    private int maxStudents;

    /** Har bir moduldagi darslar soni (standart 12, markazga qarab 8/12/20) */
    @Builder.Default
    @Column(name = "lessons_per_module", nullable = false)
    private int lessonsPerModule = 12;

    /** Guruh holati */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private GroupStatus status;

    /** Dars jadvali; N+1 so'rovlarning oldini olish uchun 50 tadan guruhlab yuklanadi */
    @ElementCollection
    @CollectionTable(name = "group_schedules", joinColumns = @JoinColumn(name = "group_id"))
    @BatchSize(size = 50)
    @Builder.Default
    private List<ScheduleSlot> schedule = new ArrayList<>();
}