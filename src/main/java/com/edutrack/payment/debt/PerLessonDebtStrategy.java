package com.edutrack.payment.debt;

import com.edutrack.center.domain.PaymentModel;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** Darsbay to'lov: kurs narxi (bitta dars narxi) x o'quvchi yozilgandan beri o'tgan darslar soni. */
@Component
public class PerLessonDebtStrategy implements DebtCalculationStrategy {

    /** Bu strategiya darsbay to'lov uchun */
    @Override
    public PaymentModel supports() {
        return PaymentModel.PER_LESSON;
    }

    /** Faqat [from, to] oralig'idagi darslar sanaladi */
    @Override
    public BigDecimal expectedAmount(DebtContext context) {
        // O'quvchi guruhda bo'lgan davrda o'tgan darslar soni
        long lessons = context.groupLessonDates().stream()
                .filter(date -> !date.isBefore(context.from()) && !date.isAfter(context.to()))
                .count();
        return context.coursePrice().multiply(BigDecimal.valueOf(lessons)).setScale(2, RoundingMode.HALF_UP);
    }
}