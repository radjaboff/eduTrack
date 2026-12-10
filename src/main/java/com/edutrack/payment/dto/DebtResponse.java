package com.edutrack.payment.dto;

import com.edutrack.center.domain.PaymentModel;

import java.math.BigDecimal;
import java.util.List;

/**
 * O'quvchining qarzdorlik hisoboti.
 *
 * @param student       o'quvchi (id va to'liq ism)
 * @param currency      valyuta kodi (markaz sozlamasidan)
 * @param groups        guruhlar bo'yicha hisob
 * @param totalExpected jami kutilgan summa
 * @param totalPaid     jami to'langan summa
 * @param totalDebt     jami qarz (manfiy bo'lsa ortiqcha to'langan)
 */
public record DebtResponse(PaymentResponse.StudentRef student, String currency, List<DebtGroupItem> groups,
                           BigDecimal totalExpected, BigDecimal totalPaid, BigDecimal totalDebt) {

    /**
     * Bitta guruh bo'yicha hisob.
     *
     * @param groupId      guruh id'si
     * @param groupName    guruh nomi
     * @param courseName   kurs nomi
     * @param paymentModel hisob turi
     * @param expected     kutilgan summa
     * @param paid         to'langan summa
     * @param debt         qarz (expected - paid)
     */
    public record DebtGroupItem(Long groupId, String groupName, String courseName, PaymentModel paymentModel,
                                BigDecimal expected, BigDecimal paid, BigDecimal debt) {
    }
}