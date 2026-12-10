package com.edutrack.report.domain;

import com.edutrack.common.exception.AppException;
import com.edutrack.common.exception.ErrorCode;

import java.util.Locale;

/** Tushum hisobotini guruhlash birligi (kun yoki oy). */
public enum ReportGroupBy {

    /** Kunlar bo'yicha (davr kaliti: 2027-03-15) */
    DAY("YYYY-MM-DD"),
    /** Oylar bo'yicha (davr kaliti: 2027-03) */
    MONTH("YYYY-MM");

    /** PostgreSQL to_char shabloni (faqat shu doimiy qiymatlar SQL'ga qo'yiladi) */
    private final String sqlPattern;

    /** Shablonni saqlaydi */
    ReportGroupBy(String sqlPattern) {
        this.sqlPattern = sqlPattern;
    }

    /** SQL to_char shabloni */
    public String sqlPattern() {
        return sqlPattern;
    }

    /** API'dagi kichik harfli nom (day yoki month) */
    public String apiName() {
        return name().toLowerCase(Locale.ROOT);
    }

    /** So'rov parametridan o'qiydi: bo'sh bo'lsa MONTH, noma'lum qiymat bo'lsa 400 */
    public static ReportGroupBy parse(String value) {
        if (value == null || value.isBlank()) {
            return MONTH;
        }
        return switch (value.trim().toLowerCase(Locale.ROOT)) {
            case "day" -> DAY;
            case "month" -> MONTH;
            default -> throw new AppException(ErrorCode.VALIDATION_ERROR, "groupBy qiymati day yoki month bo'lishi kerak");
        };
    }
}