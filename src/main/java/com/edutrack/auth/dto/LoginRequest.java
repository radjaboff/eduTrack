package com.edutrack.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/**
 * Login so'rovi.
 *
 * @param phone    telefon raqami (+998XXXXXXXXX)
 * @param password parol
 */
public record LoginRequest(
        @NotBlank(message = "Telefon raqami kiritilishi shart")
        @Pattern(regexp = "^\\+998\\d{9}$", message = "Telefon formati: +998XXXXXXXXX")
        String phone,

        @NotBlank(message = "Parol kiritilishi shart")
        String password
) {
}