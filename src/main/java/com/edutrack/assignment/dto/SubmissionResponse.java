package com.edutrack.assignment.dto;

import com.edutrack.assignment.domain.Submission;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Topshirish haqida javob.
 *
 * @param id           id
 * @param assignmentId vazifa id'si
 * @param student      o'quvchi (id va to'liq ism)
 * @param textAnswer   matnli javob
 * @param hasFile      fayl yuklanganmi
 * @param fileName     faylning asl nomi
 * @param fileSize     fayl hajmi (bayt)
 * @param late         muddatdan keyin topshirilganmi
 * @param graded       baholanganmi
 * @param submittedAt  topshirilgan vaqt
 * @param score        olingan ball (baholanmagan bo'lsa null)
 * @param maxScore     vazifaning eng yuqori balli
 * @param gradeComment baho izohi (bo'lmasa null)
 */
public record SubmissionResponse(Long id, Long assignmentId, StudentRef student, String textAnswer, boolean hasFile,
                                 String fileName, Long fileSize, boolean late, boolean graded, Instant submittedAt,
                                 BigDecimal score, BigDecimal maxScore, String gradeComment) {

    /** O'quvchining qisqa ma'lumoti. */
    public record StudentRef(Long id, String fullName) {
    }

    /** Entity'dan javob obyektini yaratadi (tranzaksiya ichida chaqirilishi kerak) */
    public static SubmissionResponse from(Submission s) {
        return new SubmissionResponse(s.getId(), s.getAssignment().getId(),
                new StudentRef(s.getStudent().getId(), s.getStudent().getFirstName() + " " + s.getStudent().getLastName()),
                s.getTextAnswer(), s.getFileKey() != null, s.getFileName(), s.getFileSize(),
                s.isLate(), s.isGraded(), s.getSubmittedAt(),
                s.getScore(), s.getAssignment().getMaxScore(), s.getGradeComment());
    }
}