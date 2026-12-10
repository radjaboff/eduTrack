package com.edutrack.grade.dto;

import com.edutrack.grade.domain.Grade;
import com.edutrack.grade.domain.GradeKind;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;

/**
 * Baho haqida javob.
 *
 * @param id          id
 * @param kind        turi (ASSIGNMENT yoki EXAM)
 * @param title       vazifa yoki imtihon nomi
 * @param groupId     guruh id'si
 * @param groupName   guruh nomi
 * @param studentId   o'quvchi id'si
 * @param studentName o'quvchi to'liq ismi
 * @param score       ball
 * @param maxScore    eng yuqori ball
 * @param percent     foizda (ball / maksimum * 100)
 * @param weight      vazni
 * @param comment     izoh
 * @param gradedAt    oxirgi o'zgargan vaqt
 */
public record GradeResponse(Long id, GradeKind kind, String title, Long groupId, String groupName,
                            Long studentId, String studentName, BigDecimal score, BigDecimal maxScore,
                            BigDecimal percent, BigDecimal weight, String comment, Instant gradedAt) {

    /** Entity'dan javob obyektini yaratadi (tranzaksiya ichida chaqirilishi kerak) */
    public static GradeResponse from(Grade g) {
        BigDecimal percent = g.getScore().multiply(BigDecimal.valueOf(100))
                .divide(g.getMaxScore(), 2, RoundingMode.HALF_UP);
        return new GradeResponse(g.getId(), g.getKind(), g.getTitle(), g.getGroup().getId(), g.getGroup().getName(),
                g.getStudent().getId(), g.getStudent().getFirstName() + " " + g.getStudent().getLastName(),
                g.getScore(), g.getMaxScore(), percent, g.getWeight(), g.getComment(), g.getUpdatedAt());
    }
}