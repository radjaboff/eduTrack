package com.edutrack.common.exception;

/**
 * Kerakli yozuv topilmaganda tashlanadi (404).
 */
public class ResourceNotFoundException extends AppException {

    /** Resurs nomi va id'si bo'yicha xabar yaratadi, masalan: "Guruh topilmadi: id=5" */
    public ResourceNotFoundException(String resource, Object id) {
        super(ErrorCode.NOT_FOUND, resource + " topilmadi: id=" + id);
    }
}