package com.edutrack.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Foydalanuvchi parolini admin tomonidan tiklash so'rovi.
 *
 * @param newPassword yangi parol
 */
public record ResetPasswordRequest(
        @NotBlank(message = "Yangi parol kiritilishi shart")
        @Size(min = 8, max = 72, message = "Parol 8 dan 72 belgigacha bo'lishi kerak")
        String newPassword
) {
}