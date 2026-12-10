package com.edutrack.common.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.Instant;

/**
 * Barcha muvaffaqiyatli javoblar uchun yagona format.
 *
 * @param <T> javobdagi ma'lumot turi
 */
@Getter
@AllArgsConstructor(access = AccessLevel.PRIVATE) // Obyektni faqat quyidagi static metodlar orqali yaratamiz
@JsonInclude(JsonInclude.Include.NON_NULL) // null maydonlar JSON'ga chiqmaydi
public class ApiResponse<T> {

    /** So'rov muvaffaqiyatli bo'lganini bildiradi (doim true) */
    private final boolean success;

    /** Qisqa xabar */
    private final String message;

    /** Asosiy ma'lumot (bo'lmasligi mumkin) */
    private final T data;

    /** Javob yaratilgan vaqt (UTC) */
    private final Instant timestamp;

    /** Faqat ma'lumot bilan javob yaratadi, xabar "OK" bo'ladi */
    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(true, "OK", data, Instant.now());
    }

    /** Xabar va ma'lumot bilan javob yaratadi */
    public static <T> ApiResponse<T> ok(String message, T data) {
        return new ApiResponse<>(true, message, data, Instant.now());
    }

    /** Ma'lumotsiz, faqat xabar bilan javob yaratadi (masalan, o'chirish natijasi) */
    public static ApiResponse<Void> message(String message) {
        return new ApiResponse<>(true, message, null, Instant.now());
    }
}