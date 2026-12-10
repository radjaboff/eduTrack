package com.edutrack.auth.dto;

import com.edutrack.user.domain.Role;
import com.edutrack.user.domain.User;

/**
 * Foydalanuvchi haqida qisqa ma'lumot (parolsiz).
 *
 * @param id        foydalanuvchi id'si
 * @param centerId  markaz id'si (SUPER_ADMIN uchun null)
 * @param firstName ism
 * @param lastName  familiya
 * @param phone     telefon
 * @param role      rol
 */
public record UserInfoResponse(Long id, Long centerId, String firstName, String lastName, String phone, Role role) {

    /** Entity'dan javob obyektini yaratadi */
    public static UserInfoResponse from(User user) {
        Long centerId = user.getCenter() == null ? null : user.getCenter().getId();
        return new UserInfoResponse(user.getId(), centerId, user.getFirstName(),
                user.getLastName(), user.getPhone(), user.getRole());
    }
}