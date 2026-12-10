package com.edutrack.center.domain;

/** Markaz uchun yoqiladigan yoki o'chiriladigan modullar (feature flag). */
public enum Feature {
    /** Dars materiallari moduli */
    MATERIALS,
    /** Vazifalar va topshirish moduli */
    ASSIGNMENTS,
    /** Baholar moduli */
    GRADES,
    /** Ota-ona kabineti */
    PARENT_PORTAL,
    /** Kengaytirilgan hisobotlar */
    REPORTS_ADVANCED,
    /** Bildirishnomalar (keyinchalik Telegram/SMS) */
    NOTIFICATIONS
}