package com.edutrack.payment.debt;

import com.edutrack.center.domain.PaymentModel;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;

/** Oylik to'lov: kurs narxi x oylar soni (yozilgan oydan joriy oygacha, kurs davomiyligidan oshmaydi). */
@Component
public class MonthlyDebtStrategy implements DebtCalculationStrategy {

    /** Bu strategiya oylik to'lov uchun */
    @Override
    public PaymentModel supports() {
        return PaymentModel.MONTHLY;
    }

    /** Boshlanish va tugash oylari ham hisobga olinadi (oyning o'rtasida yozilgan o'quvchi to'liq oy to'laydi) */
    @Override
    public BigDecimal expectedAmount(DebtContext context) {
        // Boshlanish va tugash oylari orasidagi oylar soni (ikkala oy ham kiradi)
        long months = ChronoUnit.MONTHS.between(YearMonth.from(context.from()), YearMonth.from(context.to())) + 1;
        long chargedMonths = Math.max(0, Math.min(months, context.courseDurationMonths()));
        return context.coursePrice().multiply(BigDecimal.valueOf(chargedMonths)).setScale(2, RoundingMode.HALF_UP);
    }
}