package com.edutrack.payment.debt;

import com.edutrack.center.domain.PaymentModel;

import java.math.BigDecimal;

/** Kutilayotgan to'lov summasini hisoblash strategiyasi (Open/Closed: yangi tur uchun yangi implementatsiya). */
public interface DebtCalculationStrategy {

    /** Strategiya qaysi to'lov turiga mos kelishini bildiradi */
    PaymentModel supports();

    /** Berilgan ma'lumot bo'yicha kutilayotgan summani (2 xona aniqlikda) hisoblaydi */
    BigDecimal expectedAmount(DebtContext context);
}