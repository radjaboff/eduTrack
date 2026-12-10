package com.edutrack.storage;

/**
 * Saqlangan fayl haqida ma'lumot.
 *
 * @param key          saqlash kaliti
 * @param originalName foydalanuvchi yuborgan asl nom (tozalangan)
 * @param size         hajmi (bayt)
 */
public record StoredFile(String key, String originalName, long size) {
}