package com.edutrack.payment.repository;

import com.edutrack.payment.domain.Payment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

/** To'lovlar bilan bazada ishlash. */
public interface PaymentRepository extends JpaRepository<Payment, Long>, JpaSpecificationExecutor<Payment> {

    /** Sahifalangan ro'yxatni o'quvchi va guruhi bilan birga bitta so'rovda yuklaydi (N+1 oldini olish) */
    @Override
    @EntityGraph(attributePaths = {"student", "group"})
    Page<Payment> findAll(Specification<Payment> spec, Pageable pageable);

    /** Tartiblangan ro'yxatni o'quvchi va guruhi bilan birga yuklaydi */
    @Override
    @EntityGraph(attributePaths = {"student", "group"})
    List<Payment> findAll(Specification<Payment> spec, Sort sort);

    /** Bekor qilinmagan to'lovni FAQAT berilgan markaz ichidan topadi */
    @EntityGraph(attributePaths = {"student", "group"})
    Optional<Payment> findByIdAndCenterIdAndCancelledFalse(Long id, Long centerId);

    /** Bitta o'quvchining guruhlar bo'yicha jami to'lovlari (bekor qilinmaganlar) */
    @Query("select p.student.id as studentId, p.group.id as groupId, sum(p.amount) as total, "
            + "max(p.paidAt) as lastPaidAt from Payment p "
            + "where p.centerId = :centerId and p.cancelled = false and p.student.id = :studentId "
            + "group by p.student.id, p.group.id")
    List<PaymentTotal> findTotalsByStudent(@Param("centerId") Long centerId, @Param("studentId") Long studentId);

    /** Markazdagi barcha o'quvchi-guruh juftliklari bo'yicha jami to'lovlar (bekor qilinmaganlar) */
    @Query("select p.student.id as studentId, p.group.id as groupId, sum(p.amount) as total, "
            + "max(p.paidAt) as lastPaidAt from Payment p "
            + "where p.centerId = :centerId and p.cancelled = false "
            + "group by p.student.id, p.group.id")
    List<PaymentTotal> findTotalsByCenter(@Param("centerId") Long centerId);
}