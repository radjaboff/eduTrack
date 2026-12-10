package com.edutrack.payment.dto;

import com.edutrack.payment.domain.PaymentMethod;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * To'lov qabul qilish so'rovi.
 *
 * @param studentId o'quvchi id'si
 * @param groupId   guruh id'si (o'quvchi shu guruhga yozilgan bo'lishi kerak)
 * @param amount    summa (0 dan katta, 2 xonagacha kasr)
 * @param method    usul: CASH, CARD yoki TRANSFER
 * @param paidAt    to'lov vaqti (berilmasa hozir; kelajakda bo'lmasligi kerak)
 * @param note      izoh (ixtiyoriy)
 */
public record CreatePaymentRequest(
        @NotNull(message = "O'quvchi kiritilishi shart")
        Long studentId,

        @NotNull(message = "Guruh kiritilishi shart")
        Long groupId,

        @NotNull(message = "Summa kiritilishi shart")
        @DecimalMin(value = "0.01", message = "Summa 0 dan katta bo'lishi kerak")
        @Digits(integer = 12, fraction = 2, message = "Summa formati noto'g'ri")
        BigDecimal amount,

        @NotNull(message = "To'lov usuli kiritilishi shart")
        PaymentMethod method,

        Instant paidAt,

        @Size(max = 255, message = "Izoh 255 belgidan oshmasligi kerak")
        String note
) {
}