package com.edutrack.payment.debt;

import com.edutrack.center.domain.PaymentModel;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** Kurs uchun bir martalik to'lov: kurs narxi bir marta. */
@Component
public class PerCourseDebtStrategy implements DebtCalculationStrategy {

    /** Bu strategiya kurs uchun bir martalik to'lov uchun */
    @Override
    public PaymentModel supports() {
        return PaymentModel.PER_COURSE;
    }

    /** Muddat va darslar sonidan qat'i nazar, kurs narxining o'zi */
    @Override
    public BigDecimal expectedAmount(DebtContext context) {
        return context.coursePrice().setScale(2, RoundingMode.HALF_UP);
    }
}