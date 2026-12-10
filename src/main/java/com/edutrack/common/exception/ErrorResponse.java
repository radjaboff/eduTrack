package com.edutrack.common.exception;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.Instant;
import java.util.List;

/**
 * Barcha xatolar uchun yagona javob formati.
 *
 * @param success   doim false
 * @param code      xato kodi (ErrorCode nomi)
 * @param message   foydalanuvchi uchun tushunarli xabar
 * @param errors    maydon darajasidagi xatolar (faqat validatsiyada bo'ladi)
 * @param timestamp xato yuz bergan vaqt (UTC)
 * @param path      qaysi endpointda xato bo'lgani
 */
@JsonInclude(JsonInclude.Include.NON_NULL) // errors bo'lmasa JSON'ga chiqmaydi
public record ErrorResponse(
        boolean success,
        String code,
        String message,
        List<FieldErrorDetail> errors,
        Instant timestamp,
        String path
) {

    /**
     * Bitta maydon xatosi.
     *
     * @param field   xato bo'lgan maydon nomi
     * @param message shu maydon uchun xabar
     */
    public record FieldErrorDetail(String field, String message) {
    }
}