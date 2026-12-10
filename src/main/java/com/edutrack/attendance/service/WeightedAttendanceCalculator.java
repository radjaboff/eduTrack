package com.edutrack.attendance.service;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** Vaznli davomat foizi: (bor + kech * vazn) / belgilangan darslar * 100. */
@Component
public class WeightedAttendanceCalculator implements AttendanceCalculator {

    /** Foizni 100 ga ko'paytirish uchun */
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    /** Foizni hisoblaydi va 2 xona aniqlikda yaxlitlaydi (HALF_UP) */
    @Override
    public BigDecimal percent(long present, long late, long absent, BigDecimal lateWeight) {
        // Belgilangan darslarning umumiy soni
        long total = present + late + absent;
        if (total == 0) {
            return BigDecimal.ZERO.setScale(2);
        }
        // To'liq hisoblangan "ball": bor = 1, kech = vazn, yo'q = 0
        BigDecimal earned = BigDecimal.valueOf(present).add(lateWeight.multiply(BigDecimal.valueOf(late)));
        return earned.multiply(HUNDRED).divide(BigDecimal.valueOf(total), 2, RoundingMode.HALF_UP);
    }
}