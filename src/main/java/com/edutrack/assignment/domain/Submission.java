package com.edutrack.assignment.domain;

import com.edutrack.common.entity.BaseEntity;
import com.edutrack.user.domain.User;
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

/** O'quvchining vazifaga javobi (matn va/yoki fayl). */
@Entity
@Table(name = "submissions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Submission extends BaseEntity {

    /** Topshirish qaysi markazga tegishli */
    @Column(name = "center_id", nullable = false)
    private Long centerId;

    /** Qaysi vazifaga */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "assignment_id", nullable = false)
    private Assignment assignment;

    /** Kim topshirgan */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    /** Matnli javob */
    @Column(name = "text_answer", length = 4000)
    private String textAnswer;

    /** Saqlangan fayl kaliti (fayl yo'q bo'lsa null) */
    @Column(name = "file_key", length = 255)
    private String fileKey;

    /** Faylning asl nomi */
    @Column(name = "file_name", length = 255)
    private String fileName;

    /** Fayl hajmi (bayt) */
    @Column(name = "file_size")
    private Long fileSize;

    /** Muddatdan keyin topshirilganmi */
    @Column(nullable = false)
    private boolean late;

    /** Baholanganmi (baholangan topshirishni o'zgartirib bo'lmaydi) */
    @Column(nullable = false)
    private boolean graded;



    /** Oxirgi qo'yilgan ball (baholanmagan bo'lsa null); ko'rsatish uchun nusxa, faqat GradeService yozadi */
    @Column(precision = 6, scale = 2)
    private BigDecimal score;

    /** Baho izohi (nusxa) */
    @Column(name = "grade_comment", length = 1000)
    private String gradeComment;

    /** Oxirgi topshirilgan vaqt */
    @Column(name = "submitted_at", nullable = false)
    private Instant submittedAt;
}