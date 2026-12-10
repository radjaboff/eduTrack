package com.edutrack.grade.service;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Collection;

/** Vaznli o'rtacha: sum(ball / maksimum * vazn) / sum(vazn) * 100. */
@Component
public class WeightedGradeCalculator implements GradeCalculator {

    /** Foizga o'tkazish uchun */
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    /** Vaznli o'rtacha foizni 2 xona aniqlikda (HALF_UP) hisoblaydi */
    @Override
    public BigDecimal averagePercent(Collection<GradePoint> points) {
        // Har bahoning (ball/maksimum * vazn) yig'indisi
        BigDecimal weightedSum = BigDecimal.ZERO;
        // Vaznlar yig'indisi
        BigDecimal weightSum = BigDecimal.ZERO;
        for (GradePoint point : points) {
            BigDecimal ratio = point.score().divide(point.maxScore(), 10, RoundingMode.HALF_UP);
            weightedSum = weightedSum.add(ratio.multiply(point.weight()));
            weightSum = weightSum.add(point.weight());
        }
        if (weightSum.signum() == 0) {
            return BigDecimal.ZERO.setScale(2);
        }
        return weightedSum.multiply(HUNDRED).divide(weightSum, 2, RoundingMode.HALF_UP);
    }
}