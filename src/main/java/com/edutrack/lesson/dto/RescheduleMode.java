package com.edutrack.lesson.dto;

/** Darsni ko'chirish yoki bekor qilish usuli. */
public enum RescheduleMode {
    /** Darsni keyingi jadval kuniga surish va shu moduldagi keyingi barcha rejalashtirilgan darslarni ham surish */
    SHIFT,
    /** Faqat shu darsni aniq bir boshqa sanaga ko'chirish */
    MOVE_DATE,
    /** Darsni bekor qilingan (CANCELLED) holatga o'tkazish */
    CANCEL
}
