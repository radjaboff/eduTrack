package com.edutrack.user.dto;

import com.edutrack.user.domain.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Yangi foydalanuvchi yaratish so'rovi (ADMIN o'z markazi uchun).
 *
 * @param firstName ism
 * @param lastName  familiya
 * @param phone     telefon (login), +998XXXXXXXXX
 * @param password  boshlang'ich parol
 * @param role      rol: TEACHER, STUDENT yoki PARENT
 */
public record CreateUserRequest(
        @NotBlank(message = "Ism kiritilishi shart")
        @Size(max = 80, message = "Ism 80 belgidan oshmasligi kerak")
        String firstName,

        @NotBlank(message = "Familiya kiritilishi shart")
        @Size(max = 80, message = "Familiya 80 belgidan oshmasligi kerak")
        String lastName,

        @NotBlank(message = "Telefon kiritilishi shart")
        @Pattern(regexp = "^\\+998\\d{9}$", message = "Telefon formati: +998XXXXXXXXX")
        String phone,

        @NotBlank(message = "Parol kiritilishi shart")
        @Size(min = 8, max = 72, message = "Parol 8 dan 72 belgigacha bo'lishi kerak")
        String password,

        @NotNull(message = "Rol kiritilishi shart")
        Role role
) {
}