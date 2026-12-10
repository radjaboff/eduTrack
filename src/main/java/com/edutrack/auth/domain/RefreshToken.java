package com.edutrack.auth.domain;

import com.edutrack.common.entity.BaseEntity;
import com.edutrack.user.domain.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/** Refresh token yozuvi. Tokenning o'zi emas, faqat uning hash'i saqlanadi. */
@Entity
@Table(name = "refresh_tokens")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RefreshToken extends BaseEntity {

    /** Token egasi */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    /** Tokenning SHA-256 hash'i (hex) */
    @Column(name = "token_hash", nullable = false, unique = true, length = 64)
    private String tokenHash;

    /** Amal qilish muddati tugaydigan vaqt */
    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    /** Bekor qilinganmi (logout yoki yangilanganda true) */
    @Column(nullable = false)
    private boolean revoked;
}