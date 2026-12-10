package com.edutrack.user.domain;

import com.edutrack.center.domain.Center;
import com.edutrack.common.entity.BaseEntity;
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

/** Tizim foydalanuvchisi (admin, o'qituvchi, o'quvchi, ota-ona yoki super admin). */
@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User extends BaseEntity {

    /** Foydalanuvchi tegishli markaz (SUPER_ADMIN uchun null); kerak bo'lganda yuklanadi */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "center_id")
    private Center center;

    /** Ism */
    @Column(name = "first_name", nullable = false, length = 80)
    private String firstName;

    /** Familiya */
    @Column(name = "last_name", nullable = false, length = 80)
    private String lastName;

    /** Telefon raqami (login sifatida) */
    @Column(nullable = false, length = 13)
    private String phone;

    /** BCrypt bilan shifrlangan parol */
    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    /** Foydalanuvchi roli */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role;

    /** Holati; standart ACTIVE */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private UserStatus status = UserStatus.ACTIVE;

    /** Profil rasmi manzili (ixtiyoriy) */
    @Column(name = "avatar_url", length = 255)
    private String avatarUrl;

    /** O'chirilgan deb belgilanganmi (soft delete) */
    @Column(nullable = false)
    @Builder.Default
    private boolean deleted = false;
}