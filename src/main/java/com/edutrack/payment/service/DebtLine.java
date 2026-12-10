package com.edutrack.payment.service;

import com.edutrack.center.domain.PaymentModel;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Bitta o'quvchi-guruh juftligi bo'yicha qarz hisobi (ichki natija; dashboard ham foydalanadi).
 *
 * @param studentId     o'quvchi id'si
 * @param groupId       guruh id'si
 * @param groupName     guruh nomi
 * @param courseName    kurs nomi
 * @param paymentModel  hisob turi
 * @param expected      kutilgan summa
 * @param paid          to'langan summa
 * @param debt          qarz (expected - paid)
 * @param lastPaymentAt oxirgi to'lov vaqti
 */
public record DebtLine(Long studentId, Long groupId, String groupName, String courseName,
                       PaymentModel paymentModel, BigDecimal expected, BigDecimal paid, BigDecimal debt,
                       Instant lastPaymentAt) {
}