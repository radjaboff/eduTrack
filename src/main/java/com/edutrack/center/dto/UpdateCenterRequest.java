package com.edutrack.center.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Markaz ma'lumotlarini yangilash so'rovi.
 *
 * @param name    markaz nomi
 * @param address manzil (ixtiyoriy)
 * @param phone   telefon (ixtiyoriy)
 */
public record UpdateCenterRequest(
        @NotBlank(message = "Markaz nomi kiritilishi shart")
        @Size(max = 150, message = "Markaz nomi 150 belgidan oshmasligi kerak")
        String name,

        @Size(max = 255, message = "Manzil 255 belgidan oshmasligi kerak")
        String address,

        @Pattern(regexp = "^\\+998\\d{9}$", message = "Telefon formati: +998XXXXXXXXX")
        String phone
) {
}