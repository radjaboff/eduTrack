package com.edutrack.grade.service;

import java.math.BigDecimal;
import java.util.Collection;

/** O'rtacha bahoni hisoblash strategiyasi (yangi qoida kerak bo'lsa yangi implementatsiya qo'shiladi). */
public interface GradeCalculator {

    /**
     * Bitta bahoning hisobga kiradigan qismi.
     *
     * @param score    olingan ball
     * @param maxScore eng yuqori ball (0 dan katta)
     * @param weight   vazni (0 dan katta)
     */
    record GradePoint(BigDecimal score, BigDecimal maxScore, BigDecimal weight) {
    }

    /** O'rtacha bahoni foizda (0.00 - 100.00) qaytaradi; baho bo'lmasa 0.00 */
    BigDecimal averagePercent(Collection<GradePoint> points);
}