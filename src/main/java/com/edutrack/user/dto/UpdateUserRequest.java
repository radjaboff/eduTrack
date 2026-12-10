package com.edutrack.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Foydalanuvchi ma'lumotlarini yangilash so'rovi (rol va parol bu yerda o'zgarmaydi).
 *
 * @param firstName ism
 * @param lastName  familiya
 * @param phone     telefon (login)
 */
public record UpdateUserRequest(
        @NotBlank(message = "Ism kiritilishi shart")
        @Size(max = 80, message = "Ism 80 belgidan oshmasligi kerak")
        String firstName,

        @NotBlank(message = "Familiya kiritilishi shart")
        @Size(max = 80, message = "Familiya 80 belgidan oshmasligi kerak")
        String lastName,

        @NotBlank(message = "Telefon kiritilishi shart")
        @Pattern(regexp = "^\\+998\\d{9}$", message = "Telefon formati: +998XXXXXXXXX")
        String phone
) {
}