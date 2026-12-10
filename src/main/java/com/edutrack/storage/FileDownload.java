package com.edutrack.storage;

import org.springframework.core.io.Resource;

/**
 * Yuklab olinadigan fayl.
 *
 * @param resource fayl mazmuni
 * @param fileName foydalanuvchiga ko'rsatiladigan nom
 */
public record FileDownload(Resource resource, String fileName) {
}