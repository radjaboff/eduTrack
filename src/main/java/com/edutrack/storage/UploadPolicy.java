package com.edutrack.storage;

import java.util.Set;

/** Yuklanadigan fayllar uchun umumiy qoidalar (ruxsat etilgan turlar va hajmlar). */
public final class UploadPolicy {

    /** Hujjat va rasm kengaytmalari (SVG va HTML ataylab yo'q: ular skript ishga tushirishi mumkin) */
    public static final Set<String> DOCUMENT_EXTENSIONS =
            Set.of("pdf", "docx", "pptx", "xlsx", "txt", "png", "jpg", "jpeg", "zip");

    /** Faqat rasm kengaytmalari (profil rasmi uchun) */
    public static final Set<String> IMAGE_EXTENSIONS = Set.of("png", "jpg", "jpeg");

    /** Topshirish fayli eng katta hajmi: 10 MB */
    public static final long SUBMISSION_MAX_BYTES = 10L * 1024 * 1024;

    /** Dars materiali eng katta hajmi: 20 MB */
    public static final long MATERIAL_MAX_BYTES = 20L * 1024 * 1024;

    /** Profil rasmi eng katta hajmi: 2 MB */
    public static final long AVATAR_MAX_BYTES = 2L * 1024 * 1024;

    /** Util sinf, obyekt yaratilmaydi */
    private UploadPolicy() {
    }
}