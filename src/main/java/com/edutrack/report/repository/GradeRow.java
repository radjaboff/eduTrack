package com.edutrack.report.repository;

import java.math.BigDecimal;

/**
 * Bitta baho qatori (o'rtacha hisoblash uchun xom ma'lumot).
 *
 * @param groupId   guruh id'si
 * @param studentId o'quvchi id'si
 * @param score     olingan ball
 * @param maxScore  eng yuqori ball
 * @param weight    vazni
 */
public record GradeRow(Long groupId, Long studentId, BigDecimal score, BigDecimal maxScore, BigDecimal weight) {
}