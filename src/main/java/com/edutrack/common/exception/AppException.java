package com.edutrack.common.exception;

import lombok.Getter;

/**
 * Loyihadagi barcha o'zimiz tashlaydigan xatolarning asosiy sinfi.
 */
@Getter
public class AppException extends RuntimeException {

    /** Xato kodi (status shundan olinadi) */
    private final ErrorCode errorCode;

    /** Xato kodi va foydalanuvchiga ko'rsatiladigan xabar bilan yaratadi */
    public AppException(ErrorCode errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }
}