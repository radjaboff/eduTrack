package com.edutrack.payment.repository;

import java.math.BigDecimal;
import java.time.Instant;

/** O'quvchi va guruh juftligi bo'yicha jami to'langan summa (so'rov natijasi uchun proyeksiya). */
public interface PaymentTotal {

    /** O'quvchi id'si */
    Long getStudentId();

    /** Guruh id'si */
    Long getGroupId();

    /** Bekor qilinmagan to'lovlar yig'indisi */
    BigDecimal getTotal();

    /** Oxirgi to'lov vaqti */
    Instant getLastPaidAt();
}