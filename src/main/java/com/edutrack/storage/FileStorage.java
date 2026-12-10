package com.edutrack.storage;

import org.springframework.core.io.Resource;

import java.io.InputStream;

/** Fayl saqlash shartnomasi (Port). Konkret joy (disk, S3) servislarga ko'rinmaydi. */
public interface FileStorage {

    /**
     * Faylni saqlaydi.
     *
     * @param directory saqlanadigan mantiqiy papka (masalan, "center-1/submissions")
     * @param extension kengaytma nuqtasiz (masalan, "pdf"), bo'sh bo'lishi mumkin
     * @param content   fayl mazmuni
     * @return keyinchalik faylni topish uchun kalit
     */
    String store(String directory, String extension, InputStream content);

    /** Kalit bo'yicha faylni qaytaradi; topilmasa 404 xatosini tashlaydi */
    Resource load(String key);

    /** Faylni o'chiradi (fayl yo'q bo'lsa xato bermaydi) */
    void delete(String key);
}