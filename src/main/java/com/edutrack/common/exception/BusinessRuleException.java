package com.edutrack.common.exception;

/**
 * Biznes qoidasi buzilganda tashlanadi (masalan, guruh to'lgan, ikki marta yozilish).
 */
public class BusinessRuleException extends AppException {

    /** Aniq xato kodi (odatda 409 turidagi) va xabar bilan yaratadi */
    public BusinessRuleException(ErrorCode errorCode, String message) {
        super(errorCode, message);
    }
}