package com.edutrack.payment.domain;

import com.edutrack.common.entity.BaseEntity;
import com.edutrack.group.domain.StudyGroup;
import com.edutrack.user.domain.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

/** O'quvchining guruh uchun to'lovi. Bekor qilinganda o'chmaydi, cancelled belgisi qo'yiladi. */
@Entity
@Table(name = "payments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Payment extends BaseEntity {

    /** To'lov qaysi markazga tegishli */
    @Column(name = "center_id", nullable = false)
    private Long centerId;

    /** To'lov qilgan o'quvchi */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    /** Qaysi guruh uchun */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "group_id", nullable = false)
    private StudyGroup group;

    /** Summa (pul uchun BigDecimal) */
    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal amount;

    /** To'lov usuli */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PaymentMethod method;

    /** To'lov qilingan vaqt */
    @Column(name = "paid_at", nullable = false)
    private Instant paidAt;

    /** Izoh (ixtiyoriy) */
    @Column(length = 255)
    private String note;

    /** Bekor qilinganmi */
    @Column(nullable = false)
    private boolean cancelled;

    /** Bekor qilingan vaqt */
    @Column(name = "cancelled_at")
    private Instant cancelledAt;

    /** Bekor qilgan admin id'si */
    @Column(name = "cancelled_by")
    private Long cancelledById;

    /** To'lovni qabul qilgan admin id'si */
}
