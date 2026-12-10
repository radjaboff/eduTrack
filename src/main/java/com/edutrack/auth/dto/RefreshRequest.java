package com.edutrack.auth.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * Tokenni yangilash va logout so'rovi.
 *
 * @param refreshToken refresh token
 */
public record RefreshRequest(
        @NotBlank(message = "Refresh token kiritilishi shart")
        String refreshToken
) {
}