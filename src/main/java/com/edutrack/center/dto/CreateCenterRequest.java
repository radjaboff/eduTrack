package com.edutrack.center.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Yangi markaz yaratish so'rovi (markaz bilan birga uning birinchi ADMIN'i ham yaratiladi).
 *
 * @param name           markaz nomi
 * @param address        manzil (ixtiyoriy)
 * @param phone          markaz telefoni (ixtiyoriy)
 * @param adminFirstName markaz admini ismi
 * @param adminLastName  markaz admini familiyasi
 * @param adminPhone     markaz admini telefoni (login)
 * @param adminPassword  markaz admini paroli
 */
public record CreateCenterRequest(
        @NotBlank(message = "Markaz nomi kiritilishi shart")
        @Size(max = 150, message = "Markaz nomi 150 belgidan oshmasligi kerak")
        String name,

        @Size(max = 255, message = "Manzil 255 belgidan oshmasligi kerak")
        String address,

        @Pattern(regexp = "^\\+998\\d{9}$", message = "Telefon formati: +998XXXXXXXXX")
        String phone,

        @NotBlank(message = "Admin ismi kiritilishi shart")
        @Size(max = 80, message = "Ism 80 belgidan oshmasligi kerak")
        String adminFirstName,

        @NotBlank(message = "Admin familiyasi kiritilishi shart")
        @Size(max = 80, message = "Familiya 80 belgidan oshmasligi kerak")
        String adminLastName,

        @NotBlank(message = "Admin telefoni kiritilishi shart")
        @Pattern(regexp = "^\\+998\\d{9}$", message = "Telefon formati: +998XXXXXXXXX")
        String adminPhone,

        @NotBlank(message = "Admin paroli kiritilishi shart")
        @Size(min = 8, max = 72, message = "Parol 8 dan 72 belgigacha bo'lishi kerak")
        String adminPassword
) {
}