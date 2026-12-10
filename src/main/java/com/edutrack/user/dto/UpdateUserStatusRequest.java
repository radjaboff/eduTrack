package com.edutrack.user.dto;

import com.edutrack.user.domain.UserStatus;
import jakarta.validation.constraints.NotNull;

/**
 * Foydalanuvchi holatini o'zgartirish so'rovi.
 *
 * @param status yangi holat (ACTIVE yoki BLOCKED)
 */
public record UpdateUserStatusRequest(
        @NotNull(message = "Holat kiritilishi shart")
        UserStatus status
) {
}