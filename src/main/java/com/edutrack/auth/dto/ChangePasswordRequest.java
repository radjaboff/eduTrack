package com.edutrack.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Parolni o'zgartirish so'rovi.
 *
 * @param currentPassword joriy parol
 * @param newPassword     yangi parol (8-72 belgi)
 */
public record ChangePasswordRequest(
        @NotBlank(message = "Joriy parol kiritilishi shart")
        String currentPassword,

        @NotBlank(message = "Yangi parol kiritilishi shart")
        @Size(min = 8, max = 72, message = "Parol 8 dan 72 belgigacha bo'lishi kerak")
        String newPassword
) {
}