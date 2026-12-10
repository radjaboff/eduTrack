package com.edutrack.payment.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * O'quvchining to'lovlar tarixi.
 *
 * @param student   o'quvchi (id va to'liq ism)
 * @param totalPaid jami to'langan summa (bekor qilinmaganlar)
 * @param items     to'lovlar (yangisi birinchi)
 */
public record StudentPaymentsResponse(PaymentResponse.StudentRef student, BigDecimal totalPaid,
                                      List<PaymentResponse> items) {
}