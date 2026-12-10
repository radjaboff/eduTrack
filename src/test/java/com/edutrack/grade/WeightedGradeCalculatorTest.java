package com.edutrack.grade;

import com.edutrack.grade.service.GradeCalculator.GradePoint;
import com.edutrack.grade.service.WeightedGradeCalculator;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** Vaznli o'rtacha baho hisoblash qoidalarining unit testi. */
class WeightedGradeCalculatorTest {

    /** Tekshiriladigan hisoblagich */
    private final WeightedGradeCalculator calculator = new WeightedGradeCalculator();

    /** Baho bo'lmasa 0 qaytadi */
    @Test
    void noGradesGivesZero() {
        assertThat(calculator.averagePercent(List.of())).isEqualByComparingTo("0.00");
    }

    /** Bitta baho: 7/10 = 70% */
    @Test
    void singleGradeGivesItsPercent() {
        List<GradePoint> points = List.of(point("7", "10", "1"));
        assertThat(calculator.averagePercent(points)).isEqualByComparingTo("70.00");
    }

    /** Vazn hisobga olinadi: (0.5 * 1 + 1.0 * 3) / 4 = 87.5% */
    @Test
    void weightsAreApplied() {
        List<GradePoint> points = List.of(point("50", "100", "1"), point("100", "100", "3"));
        assertThat(calculator.averagePercent(points)).isEqualByComparingTo("87.50");
    }

    /** Turli maksimumlar foizga keltiriladi va yaxlitlanadi: (0.8 * 1 + 0.9 * 2) / 3 = 86.67% */
    @Test
    void differentMaxScoresAreNormalizedAndRounded() {
        List<GradePoint> points = List.of(point("80", "100", "1"), point("9", "10", "2"));
        assertThat(calculator.averagePercent(points)).isEqualByComparingTo("86.67");
    }

    /** Matn ko'rinishidagi sonlardan baho nuqtasi yasaydi */
    private GradePoint point(String score, String max, String weight) {
        return new GradePoint(new BigDecimal(score), new BigDecimal(max), new BigDecimal(weight));
    }
}