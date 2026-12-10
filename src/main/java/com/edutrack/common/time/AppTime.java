package com.edutrack.common.time;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

/** Tizimning "bugun" sanasini va vaqt zonasi o'tkazmalarini bir joyda belgilaydi. */
public final class AppTime {

    /** Tizim ishlatadigan vaqt zonasi (O'zbekiston) */
    private static final ZoneId ZONE = ZoneId.of("Asia/Tashkent");

    /** Util sinf, obyekt yaratilmaydi */
    private AppTime() {
    }

    /** Toshkent vaqti bo'yicha bugungi sana */
    public static LocalDate today() {
        return LocalDate.now(ZONE);
    }

    /** Vaqt lahzasini Toshkent vaqtidagi sanaga aylantiradi */
    public static LocalDate toLocalDate(Instant instant) {
        return instant.atZone(ZONE).toLocalDate();
    }

    /** Berilgan sananing Toshkent vaqtidagi boshlanish lahzasi (00:00) */
    public static Instant startOfDay(LocalDate date) {
        return date.atStartOfDay(ZONE).toInstant();
    }
}