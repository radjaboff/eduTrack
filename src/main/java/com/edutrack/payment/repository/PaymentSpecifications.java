package com.edutrack.payment.repository;

import com.edutrack.payment.domain.Payment;
import com.edutrack.payment.domain.PaymentMethod;
import org.springframework.data.jpa.domain.Specification;

import java.time.Instant;

/** To'lovlarni dinamik filtrlash qoidalari. */
public final class PaymentSpecifications {

    /** Util sinf, obyekt yaratilmaydi */
    private PaymentSpecifications() {
    }

    /** Faqat berilgan markaz to'lovlari (tenant chegarasi) */
    public static Specification<Payment> inCenter(Long centerId) {
        return (root, query, cb) -> cb.equal(root.get("centerId"), centerId);
    }

    /** Faqat bekor qilinmagan to'lovlar */
    public static Specification<Payment> notCancelled() {
        return (root, query, cb) -> cb.isFalse(root.<Boolean>get("cancelled"));
    }

    /** Berilgan o'quvchining to'lovlari */
    public static Specification<Payment> forStudent(Long studentId) {
        return (root, query, cb) -> cb.equal(root.get("student").get("id"), studentId);
    }

    /** Berilgan guruh uchun to'lovlar */
    public static Specification<Payment> inGroup(Long groupId) {
        return (root, query, cb) -> cb.equal(root.get("group").get("id"), groupId);
    }

    /** Berilgan usuldagi to'lovlar */
    public static Specification<Payment> hasMethod(PaymentMethod method) {
        return (root, query, cb) -> cb.equal(root.get("method"), method);
    }

    /** Berilgan lahzadan boshlab (shu lahza ham kiradi) */
    public static Specification<Payment> paidFrom(Instant from) {
        return (root, query, cb) -> cb.greaterThanOrEqualTo(root.<Instant>get("paidAt"), from);
    }

    /** Berilgan lahzagacha (shu lahza kirmaydi) */
    public static Specification<Payment> paidBefore(Instant before) {
        return (root, query, cb) -> cb.lessThan(root.<Instant>get("paidAt"), before);
    }
}