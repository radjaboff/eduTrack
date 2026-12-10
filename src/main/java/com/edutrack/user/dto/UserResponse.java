package com.edutrack.user.dto;

import com.edutrack.user.domain.Role;
import com.edutrack.user.domain.User;
import com.edutrack.user.domain.UserStatus;

import java.time.Instant;

/**
 * Foydalanuvchi haqida javob (parol hash'i hech qachon qaytarilmaydi).
 *
 * @param id        id
 * @param firstName ism
 * @param lastName  familiya
 * @param phone     telefon
 * @param role      rol
 * @param status    holat
 * @param avatarUrl profil rasmi manzili
 * @param createdAt yaratilgan vaqt
 */
public record UserResponse(Long id, String firstName, String lastName, String phone,
                           Role role, UserStatus status, String avatarUrl, Instant createdAt) {

    /** Entity'dan javob obyektini yaratadi */
    public static UserResponse from(User user) {
        return new UserResponse(user.getId(), user.getFirstName(), user.getLastName(), user.getPhone(),
                user.getRole(), user.getStatus(), user.getAvatarUrl(), user.getCreatedAt());
    }
}