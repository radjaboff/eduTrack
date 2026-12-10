package com.edutrack.attendance;

import com.edutrack.attendance.service.WeightedAttendanceCalculator;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

/** Davomat foizi hisoblash qoidalarining unit testi. */
class WeightedAttendanceCalculatorTest {

    /** Tekshiriladigan hisoblagich */
    private final WeightedAttendanceCalculator calculator = new WeightedAttendanceCalculator();

    /** "Kech qoldi" vazn bo'yicha hisoblanadi: (8 + 0.5) / 10 = 85% */
    @Test
    void lateCountsWithWeight() {
        assertThat(calculator.percent(8, 1, 1, new BigDecimal("0.50"))).isEqualByComparingTo("85.00");
    }

    /** Belgilangan dars bo'lmasa 0 qaytadi (nolga bo'lish xatosi yo'q) */
    @Test
    void noMarkedLessonsGivesZero() {
        assertThat(calculator.percent(0, 0, 0, new BigDecimal("0.50"))).isEqualByComparingTo("0.00");
    }

    /** Hammasi "bor" bo'lsa 100% */
    @Test
    void allPresentGivesHundred() {
        assertThat(calculator.percent(5, 0, 0, new BigDecimal("0.50"))).isEqualByComparingTo("100.00");
    }

    /** Yaxlitlash HALF_UP: 1/3 = 33.33, 2/3 = 66.67 */
    @Test
    void resultIsRoundedToTwoDecimals() {
        assertThat(calculator.percent(1, 0, 2, new BigDecimal("0.50"))).isEqualByComparingTo("33.33");
        assertThat(calculator.percent(2, 0, 1, new BigDecimal("0.50"))).isEqualByComparingTo("66.67");
    }

    /** Vazn 1 bo'lsa kech qolish to'liq hisoblanadi, 0 bo'lsa umuman hisoblanmaydi */
    @Test
    void lateWeightBoundaries() {
        assertThat(calculator.percent(0, 2, 0, new BigDecimal("1.00"))).isEqualByComparingTo("100.00");
        assertThat(calculator.percent(0, 2, 0, new BigDecimal("0.00"))).isEqualByComparingTo("0.00");
    }
}