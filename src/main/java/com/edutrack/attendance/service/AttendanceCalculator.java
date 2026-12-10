package com.edutrack.attendance.service;

import java.math.BigDecimal;

/** Davomat foizini hisoblash strategiyasi (Open/Closed: yangi qoida kerak bo'lsa yangi implementatsiya qo'shiladi). */
public interface AttendanceCalculator {

    /**
     * Davomat foizini hisoblaydi.
     *
     * @param present    "bor" deb belgilangan darslar soni
     * @param late       "kech qoldi" deb belgilangan darslar soni
     * @param absent     "yo'q" deb belgilangan darslar soni
     * @param lateWeight "kech qoldi" ning vazni (0.00 - 1.00)
     * @return foiz (0.00 - 100.00), belgilangan dars bo'lmasa 0.00
     */
    BigDecimal percent(long present, long late, long absent, BigDecimal lateWeight);
}