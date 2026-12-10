package com.edutrack.payment.dto;

import com.edutrack.payment.domain.Payment;
import com.edutrack.payment.domain.PaymentMethod;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * To'lov haqida javob.
 *
 * @param id        id
 * @param student   o'quvchi (id va to'liq ism)
 * @param group     guruh (id va nom)
 * @param amount    summa
 * @param method    usul
 * @param paidAt    to'lov vaqti
 * @param note      izoh
 * @param createdAt yozilgan vaqt
 */
public record PaymentResponse(Long id, StudentRef student, GroupRef group, BigDecimal amount,
                              PaymentMethod method, Instant paidAt, String note, Instant createdAt) {

    /** O'quvchining qisqa ma'lumoti. */
    public record StudentRef(Long id, String fullName) {
    }

    /** Guruhning qisqa ma'lumoti. */
    public record GroupRef(Long id, String name) {
    }

    /** Entity'dan javob obyektini yaratadi (tranzaksiya ichida chaqirilishi kerak) */
    public static PaymentResponse from(Payment p) {
        return new PaymentResponse(p.getId(),
                new StudentRef(p.getStudent().getId(), p.getStudent().getFirstName() + " " + p.getStudent().getLastName()),
                new GroupRef(p.getGroup().getId(), p.getGroup().getName()),
                p.getAmount(), p.getMethod(), p.getPaidAt(), p.getNote(), p.getCreatedAt());
    }
}