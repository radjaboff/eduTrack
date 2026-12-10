package com.edutrack.auth.security;

import com.edutrack.center.domain.CenterStatus;
import com.edutrack.user.domain.Role;
import com.edutrack.user.domain.User;
import com.edutrack.user.domain.UserStatus;
import lombok.Getter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;

/**
 * Tizimga kirgan foydalanuvchi haqidagi ma'lumot (Spring Security "principal").
 * Controller'larda @AuthenticationPrincipal orqali olinadi.
 */
@Getter
public class AuthPrincipal implements UserDetails {

    /** Foydalanuvchi id'si */
    private final Long userId;

    /** Markaz id'si (SUPER_ADMIN uchun null) */
    private final Long centerId;

    /** Foydalanuvchi roli */
    private final Role role;

    /** Telefon raqami (login) */
    private final String phone;

    /** Parol hash'i (faqat login paytida to'ldiriladi, tokendan o'qilganda null) */
    private final String passwordHash;

    /** Akkaunt faolmi (BLOCKED bo'lsa false) */
    private final boolean enabled;

    /** Akkaunt qulflanmaganmi (markaz SUSPENDED bo'lsa false) */
    private final boolean accountNonLocked;

    /** Barcha maydonlarni o'rnatuvchi konstruktor; tashqaridan static metodlar orqali yaratiladi */
    private AuthPrincipal(Long userId, Long centerId, Role role, String phone,
                          String passwordHash, boolean enabled, boolean accountNonLocked) {
        this.userId = userId;
        this.centerId = centerId;
        this.role = role;
        this.phone = phone;
        this.passwordHash = passwordHash;
        this.enabled = enabled;
        this.accountNonLocked = accountNonLocked;
    }

    /** Bazadagi foydalanuvchidan principal yaratadi (login paytida) */
    public static AuthPrincipal fromUser(User user) {
        boolean centerActive = user.getCenter() == null
                || user.getCenter().getStatus() == CenterStatus.ACTIVE;
        Long centerId = user.getCenter() == null ? null : user.getCenter().getId();
        return new AuthPrincipal(user.getId(), centerId, user.getRole(), user.getPhone(),
                user.getPasswordHash(), user.getStatus() == UserStatus.ACTIVE, centerActive);
    }

    /** JWT ichidagi ma'lumotdan principal yaratadi (har so'rovda, bazaga murojaatsiz) */
    public static AuthPrincipal fromClaims(Long userId, Long centerId, Role role) {
        return new AuthPrincipal(userId, centerId, role, String.valueOf(userId), null, true, true);
    }

    /** O'qituvchi bo'lsa uning id'sini (faqat o'z guruhlarini ko'rishi uchun), aks holda null qaytaradi */
    public Long teacherScopeId() {
        return role == Role.TEACHER ? userId : null;
    }

    /** Foydalanuvchi huquqlari: "ROLE_" + rol nomi (masalan, ROLE_ADMIN) */
    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
    }

    /** Spring Security parolni shu metoddan oladi */
    @Override
    public String getPassword() {
        return passwordHash;
    }

    /** Spring Security uchun login nomi: bizda telefon */
    @Override
    public String getUsername() {
        return phone;
    }
}
