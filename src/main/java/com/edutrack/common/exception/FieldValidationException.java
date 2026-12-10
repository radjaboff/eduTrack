package com.edutrack.common.exception;

import lombok.Getter;

/** Aynan bitta forma maydoniga bog'lanadigan validatsiya xatosi (frontend xatoni shu maydon ostida ko'rsatadi). */
@Getter
public class FieldValidationException extends AppException {

    /** Xato bog'langan maydon nomi (masalan, currentPassword) */
    private final String field;

    /** Maydon nomi va xabar bilan yaratadi; status har doim 400 VALIDATION_ERROR */
    public FieldValidationException(String field, String message) {
        super(ErrorCode.VALIDATION_ERROR, message);
        this.field = field;
    }
}