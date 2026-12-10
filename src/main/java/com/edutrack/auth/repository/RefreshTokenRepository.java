package com.edutrack.auth.repository;

import com.edutrack.auth.domain.RefreshToken;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

/** Refresh tokenlar bilan bazada ishlash. */
public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {

    /** Hash bo'yicha tokenni egasi va uning markazi bilan birga topadi */
    @EntityGraph(attributePaths = {"user", "user.center"})
    Optional<RefreshToken> findByTokenHash(String tokenHash);

    /** Refresh token qayta ishlatilishining poyga holatini oldini olib, qatorni tranzaksiya tugaguncha qulflaydi */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @EntityGraph(attributePaths = {"user", "user.center"})
    @Query("select t from RefreshToken t where t.tokenHash = :tokenHash")
    Optional<RefreshToken> findByTokenHashForUpdate(@Param("tokenHash") String tokenHash);

    /** Foydalanuvchining barcha faol refresh tokenlarini bekor qiladi (bloklash, parol tiklash, o'chirishda) */
    @Modifying
    @Query("update RefreshToken t set t.revoked = true where t.user.id = :userId and t.revoked = false")
    void revokeAllByUserId(@Param("userId") Long userId);
}
