package com.edutrack.report.repository;

import java.math.BigDecimal;

/**
 * Bitta davr bo'yicha tushum.
 *
 * @param period davr kaliti (2027-03 yoki 2027-03-15)
 * @param amount tushum summasi
 */
public record RevenueRow(String period, BigDecimal amount) {
}