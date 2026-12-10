package com.edutrack.report.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Tushum hisoboti.
 *
 * @param from    boshlanish sanasi
 * @param to      tugash sanasi
 * @param groupBy guruhlash birligi (day yoki month)
 * @param total   jami tushum
 * @param items   davrlar bo'yicha tushum (bo'sh davrlar 0 bilan to'ldirilgan)
 */
public record RevenueReportResponse(LocalDate from, LocalDate to, String groupBy, BigDecimal total,
                                    List<RevenuePoint> items) {

    /** Bir davr tushumi. */
    public record RevenuePoint(String period, BigDecimal amount) {
    }
}