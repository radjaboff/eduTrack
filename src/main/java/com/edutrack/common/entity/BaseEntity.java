package com.edutrack.common.entity;

import jakarta.persistence.Column;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.MappedSuperclass;
import lombok.Getter;
import lombok.Setter;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.CreatedBy;
import org.springframework.data.annotation.LastModifiedBy;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;

/**
 * Barcha entity'lar uchun umumiy asos: id, vaqt auditlari va amallarni bajargan foydalanuvchi id'lari.
 * Alohida jadval yaratmaydi, faqat farzand entity'larga maydon beradi.
 */
@Getter
@Setter
@MappedSuperclass // Bu sinf o'zi jadval emas, maydonlari farzand jadvallarga o'tadi
@EntityListeners(AuditingEntityListener.class) // createdAt/updatedAt avtomatik to'ldirilishi uchun
public abstract class BaseEntity {

    /** Birlamchi kalit; bazada avtomatik oshib boradi (BIGSERIAL) */
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Yozuv yaratilgan vaqt (UTC); keyin o'zgarmaydi */
    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    /** Yozuv oxirgi marta o'zgargan vaqt (UTC); har yangilanishda o'zi yangilanadi */
    @LastModifiedDate
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    /** Yozuvni yaratgan foydalanuvchi; tizim tomonidan yaratilganda null bo'lishi mumkin */
    @CreatedBy
    @Column(name = "created_by", updatable = false)
    private Long createdBy;

    /** Yozuvni oxirgi marta o'zgartirgan foydalanuvchi */
    @LastModifiedBy
    @Column(name = "updated_by")
    private Long updatedBy;
}
