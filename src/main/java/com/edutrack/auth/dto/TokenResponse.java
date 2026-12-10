package com.edutrack.auth.dto;

/**
 * Login va refresh javobi.
 *
 * @param accessToken      qisqa muddatli token (har so'rovda yuboriladi)
 * @param refreshToken     uzoq muddatli token (access'ni yangilash uchun)
 * @param tokenType        doim "Bearer"
 * @param expiresInSeconds access token necha soniyadan keyin tugashi
 * @param user             kirgan foydalanuvchi ma'lumoti
 */
public record TokenResponse(String accessToken, String refreshToken, String tokenType,
                            long expiresInSeconds, UserInfoResponse user) {
}