package com.edutrack.payment;

import com.edutrack.payment.debt.DebtContext;
import com.edutrack.payment.debt.MonthlyDebtStrategy;
import com.edutrack.payment.debt.PerCourseDebtStrategy;
import com.edutrack.payment.debt.PerLessonDebtStrategy;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** Qarz hisoblash strategiyalarining unit testi. */
class DebtStrategiesTest {

    /** Kurs narxi (testlarda hamma joyda bir xil) */
    private static final BigDecimal PRICE = new BigDecimal("500000");

    /** Berilgan sanalar va davomiylik bilan kontekst yasaydi */
    private DebtContext context(String from, String to, int durationMonths, List<LocalDate> lessons) {
        return new DebtContext(PRICE, durationMonths, LocalDate.parse(from), LocalDate.parse(to), lessons);
    }

    /** Bir oy ichida yozilgan o'quvchi bir oy to'laydi */
    @Test
    void monthlySameMonthChargesOneMonth() {
        assertThat(new MonthlyDebtStrategy().expectedAmount(context("2027-01-15", "2027-01-31", 6, List.of())))
                .isEqualByComparingTo("500000");
    }

    /** Yanvar 15 dan mart 3 gacha: yanvar, fevral, mart = 3 oy */
    @Test
    void monthlyCountsBothBoundaryMonths() {
        assertThat(new MonthlyDebtStrategy().expectedAmount(context("2027-01-15", "2027-03-03", 6, List.of())))
                .isEqualByComparingTo("1500000");
    }

    /** Yil almashganda ham to'g'ri: dekabr, yanvar, fevral = 3 oy */
    @Test
    void monthlyWorksAcrossYearBoundary() {
        assertThat(new MonthlyDebtStrategy().expectedAmount(context("2026-12-20", "2027-02-10", 12, List.of())))
                .isEqualByComparingTo("1500000");
    }

    /** Kurs davomiyligidan oshmaydi: 6 oylik kursda 10 oy o'tsa ham 6 oy */
    @Test
    void monthlyIsCappedByCourseDuration() {
        assertThat(new MonthlyDebtStrategy().expectedAmount(context("2027-01-01", "2027-10-30", 6, List.of())))
                .isEqualByComparingTo("3000000");
    }

    /** Darsbay: faqat yozilgandan keyingi va bugungacha bo'lgan darslar sanaladi */
    @Test
    void perLessonCountsOnlyLessonsInsideEnrollmentPeriod() {
        List<LocalDate> lessons = List.of(
                LocalDate.parse("2027-01-04"), LocalDate.parse("2027-01-11"),
                LocalDate.parse("2027-01-18"), LocalDate.parse("2027-01-25"));
        // 11 yanvardan 18 yanvargacha: ikki dars
        assertThat(new PerLessonDebtStrategy().expectedAmount(context("2027-01-11", "2027-01-18", 6, lessons)))
                .isEqualByComparingTo("1000000");
    }

    /** Darslar bo'lmasa kutilgan summa 0 */
    @Test
    void perLessonWithoutLessonsIsZero() {
        assertThat(new PerLessonDebtStrategy().expectedAmount(context("2027-01-01", "2027-01-31", 6, List.of())))
                .isEqualByComparingTo("0");
    }

    /** Kurs uchun bir martalik: davr va darslardan qat'i nazar kurs narxi */
    @Test
    void perCourseIsAlwaysThePrice() {
        assertThat(new PerCourseDebtStrategy().expectedAmount(context("2027-01-01", "2027-12-31", 6, List.of())))
                .isEqualByComparingTo("500000");
    }
}