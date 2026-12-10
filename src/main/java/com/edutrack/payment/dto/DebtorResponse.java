package com.edutrack.payment.dto;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Qarzdorlar ro'yxatidagi bitta qator (o'quvchi va guruh juftligi).
 *
 * @param student       o'quvchi (id, to'liq ism, telefon)
 * @param groupId       guruh id'si
 * @param groupName     guruh nomi
 * @param expected      kutilgan summa
 * @param paid          to'langan summa
 * @param debt          qarz (0 dan katta)
 * @param lastPaymentAt oxirgi to'lov vaqti (hech qachon to'lamagan bo'lsa null)
 */
public record DebtorResponse(StudentRef student, Long groupId, String groupName, BigDecimal expected,
                             BigDecimal paid, BigDecimal debt, Instant lastPaymentAt) {

    /** Qarzdor o'quvchining qisqa ma'lumoti. */
    public record StudentRef(Long id, String fullName, String phone) {
    }
}