package com.edutrack.payment.debt;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Bitta o'quvchi-guruh juftligi uchun kutilayotgan summani hisoblash ma'lumotlari.
 *
 * @param coursePrice          kurs narxi
 * @param courseDurationMonths kurs davomiyligi (oy)
 * @param from                 hisoblash boshlanadigan sana (guruhga birinchi yozilgan kun)
 * @param to                   hisoblash tugaydigan sana (bugun yoki guruhdan chiqqan kun)
 * @param groupLessonDates     guruhning bugungacha o'tgan barcha dars sanalari
 */
public record DebtContext(BigDecimal coursePrice, int courseDurationMonths, LocalDate from, LocalDate to,
                          List<LocalDate> groupLessonDates) {
}